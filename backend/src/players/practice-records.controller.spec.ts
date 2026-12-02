import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { createTestDatabase } from '../testing/create-test-database';
import { PrismaService } from '../prisma/prisma.service';
import { MenusController } from '../menus/menus.controller';
import { PlayersController } from './players.controller';
import { PracticeRecordsController } from './practice-records.controller';

describe('Player practice records (SQLite)', () => {
  let db: PrismaClient;
  let controller: PracticeRecordsController;
  let menus: MenusController;
  const record = { playerId: 'player_1', rowId: 'row_1', pitches: 0, swings: 50, memo: 'Practice notes' };
  const update = (rows: Array<{ id?: string; menuName: string; startTime: string }>, confirmedDeletedRowIds?: string[]) => ({ title: 'Edited', date: '2026-12-02', rows, confirmedDeletedRowIds });
  beforeEach(async () => {
    db = await createTestDatabase();
    await db.player.create({ data: { id: 'player_1', name: 'Player one', teamId: 'team_001', labels: [] } });
    await db.player.create({ data: { id: 'player_2', name: 'Player two', teamId: 'team_001', labels: [] } });
    await db.player.create({ data: { id: 'foreign', name: 'Other team', teamId: 'other', labels: [] } });
    await db.menu.create({ data: { id: 'menu_1', teamId: 'team_001', title: 'Practice', date: '2026-12-02', location: '', bookmarkLabel: '全体', comment: '', rows: { create: { id: 'row_1', startTime: '09:00', menuName: 'Drill', menuItemId: 'drill', note: '' } } } });
    controller = new PracticeRecordsController(db as PrismaService);
    menus = new MenusController(db as PrismaService);
  });
  afterEach(async () => { await db.$disconnect(); });

  it('keeps one record per player/menu, preserves zero and returns player history', async () => {
    const created = await controller.save(record);
    const edited = await controller.save({ ...record, swings: 75, pitches: null });
    expect(edited.id).toBe(created.id);
    expect(edited.createdAt).toEqual(created.createdAt);
    expect(created.pitches).toBe(0);
    expect(edited.pitches).toBeNull();
    await controller.save({ ...record, playerId: 'player_2' });
    expect(await controller.list('row_1')).toHaveLength(2);
    const history = await controller.list(undefined, 'player_1');
    expect(history).toHaveLength(1);
    expect(history[0].swings).toBe(75);
    expect(history[0].row.menu.id).toBe('menu_1');
    await db.player.update({ where: { id: 'player_1' }, data: { name: 'Renamed' } });
    expect((await controller.list(undefined, 'player_1'))[0].player.name).toBe('Renamed');
  });

  it('preserves records on schedule edit and protects row deletion', async () => {
    const saved = await controller.save(record);
    const menu = await menus.updateMenu('menu_1', update([{ id: 'row_1', startTime: '10:00', menuName: 'Edited drill' }]));
    expect(menu.rows[0].playerRecordCount).toBe(1);
    expect(await db.playerPracticeRecord.findUnique({ where: { id: saved.id } })).not.toBeNull();
    await expect(menus.updateMenu('menu_1', update([{ startTime: '11:00', menuName: 'New' }]))).rejects.toBeInstanceOf(ConflictException);
    await menus.updateMenu('menu_1', update([{ startTime: '11:00', menuName: 'New' }], ['row_1']));
    expect(await db.playerPracticeRecord.count()).toBe(0);
  });

  it('blocks deletion of a player with history; deleting a record leaves the other player record', async () => {
    const saved = await controller.save(record);
    await controller.save({ ...record, playerId: 'player_2' });
    const players = new PlayersController(db as PrismaService);
    await expect(players.remove('player_1')).rejects.toBeInstanceOf(ConflictException);
    await controller.remove(saved.id);
    expect(await controller.list('row_1')).toHaveLength(1);
    await players.remove('player_1');
    expect(await db.player.findUnique({ where: { id: 'player_1' } })).toBeNull();
  });

  it('rejects missing or cross-team references', async () => {
    await expect(controller.save({ ...record, playerId: 'foreign' })).rejects.toBeInstanceOf(NotFoundException);
    await expect(controller.save({ ...record, rowId: 'missing' })).rejects.toBeInstanceOf(NotFoundException);
    expect(await db.playerPracticeRecord.count()).toBe(0);
  });

  it.each([{ pitches: -1 }, { swings: 1.5 }, { pitches: '10' }, { swings: 10001 }, { memo: 'a'.repeat(2001) }, { pitches: null, swings: null, memo: '' }])('rejects invalid counts or empty input', async patch => {
    await expect(controller.save({ ...record, ...patch })).rejects.toBeInstanceOf(BadRequestException);
    expect(await db.playerPracticeRecord.count()).toBe(0);
  });
});
