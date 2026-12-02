import { BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { createTestDatabase } from '../testing/create-test-database';
import { MenusController } from './menus.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('Menu editing record preservation (SQLite)', () => {
  let db: PrismaClient;
  let controller: MenusController;
  const body = (rows: Array<{ id?: string; startTime: string; menuName: string }>, confirmedDeletedRowIds?: string[]) => ({
    title: 'Updated practice', date: '2026-12-02', rows, confirmedDeletedRowIds,
  });
  const kept = { id: 'row_1', startTime: '08:00', menuName: 'Updated drill' };

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.menu.create({ data: {
      id: 'menu_1', teamId: 'team_1', title: 'Original practice', date: '2026-12-01', location: '', practiceType: '通常練習', bookmarkLabel: '全体', comment: '',
      rows: { create: { id: 'row_1', startTime: '07:00', menuItemId: 'drill_1', menuName: 'Original drill', note: '', session: { create: { id: 'session_1', memo: 'Keep this record' } } } },
    } });
    controller = new MenusController(db as PrismaService);
  });

  afterEach(async () => { await db.$disconnect(); });

  it('lists the earliest start time and location for calendar agendas', async () => {
    await db.menuRow.create({ data: { id: 'row_earlier', menuId: 'menu_1', startTime: '06:30', menuItemId: 'warmup', menuName: 'Warmup', note: '' } });
    const [menu] = await controller.listMenus();
    expect(menu.startTime).toBe('06:30');
    expect(menu.location).toBe('');
  });

  it.each([
    { title: '' }, { date: '2026-02-30' }, { date: 'not-a-date' },
    { rows: [] }, { rows: [{ startTime: '25:00', menuName: 'Drill' }] },
    { rows: [{ startTime: '09:00', menuName: ' ' }] },
  ])('rejects malformed schedules on both create and update: %j', async patch => {
    const input = { ...body([kept]), ...patch };
    await expect(controller.createMenu(input)).rejects.toBeInstanceOf(BadRequestException);
    await expect(controller.updateMenu('menu_1', input)).rejects.toBeInstanceOf(BadRequestException);
    expect(await db.menu.count()).toBe(1);
    expect(await db.rowSession.count()).toBe(1);
  });

  it('keeps the session, memo and timestamps while updating and adding rows', async () => {
    const before = await db.rowSession.findUniqueOrThrow({ where: { id: 'session_1' } });
    const result = await controller.updateMenu('menu_1', body([kept, { startTime: '09:00', menuName: 'New drill' }]));
    expect(result.rows).toHaveLength(2);
    expect(result.rows.find(row => row.id === 'row_1')?.sessionId).toBe('session_1');
    expect(await db.rowSession.findUnique({ where: { id: 'session_1' } })).toEqual(before);
    expect((await db.menuRow.findUniqueOrThrow({ where: { id: 'row_1' } })).menuItemId).toBe('drill_1');
  });

  it('rejects deletion of recorded rows without explicit confirmation', async () => {
    await expect(controller.updateMenu('menu_1', body([{ startTime: '09:00', menuName: 'New drill' }]))).rejects.toBeInstanceOf(ConflictException);
    expect(await db.rowSession.count()).toBe(1);
    expect((await db.menu.findUniqueOrThrow({ where: { id: 'menu_1' } })).title).toBe('Original practice');
  });

  it('removes an unrecorded row without affecting recorded rows', async () => {
    await db.menuRow.create({ data: { id: 'row_unused', menuId: 'menu_1', startTime: '10:00', menuItemId: 'unused', menuName: 'Unused drill', note: '' } });
    await controller.updateMenu('menu_1', body([kept]));
    expect(await db.menuRow.count()).toBe(1);
    expect(await db.rowSession.count()).toBe(1);
  });

  it('rejects incomplete rows instead of silently dropping recorded rows', async () => {
    await expect(controller.updateMenu('menu_1', body([{ ...kept, menuName: ' ' }]))).rejects.toBeInstanceOf(BadRequestException);
    expect(await db.rowSession.count()).toBe(1);
  });

  it('deletes only the confirmed recorded row and its session', async () => {
    await controller.updateMenu('menu_1', body([{ startTime: '09:00', menuName: 'New drill' }], ['row_1']));
    expect(await db.rowSession.count()).toBe(0);
    expect(await db.menuRow.count()).toBe(1);
  });

  it('rejects foreign and duplicate row ids without changing records', async () => {
    for (const rows of [[{ ...kept, id: 'foreign_row' }], [kept, kept]]) {
      await expect(controller.updateMenu('menu_1', body(rows))).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(await db.rowSession.count()).toBe(1);
  });

  it('rolls back row deletion and session deletion when saving fails', async () => {
    await db.$executeRawUnsafe("CREATE TRIGGER reject_update BEFORE UPDATE ON Menu BEGIN SELECT RAISE(ABORT, 'test failure'); END");
    await expect(controller.updateMenu('menu_1', body([{ startTime: '09:00', menuName: 'New drill' }], ['row_1']))).rejects.toThrow();
    expect(await db.rowSession.count()).toBe(1);
    expect(await db.menuRow.findUnique({ where: { id: 'row_1' } })).not.toBeNull();
    expect(await db.menuRow.count()).toBe(1);
  });
});
