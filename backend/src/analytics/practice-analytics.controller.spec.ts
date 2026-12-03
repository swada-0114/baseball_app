import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { PrismaClient } from '@prisma/client';
import { createTestDatabase } from '../testing/create-test-database';
import { PrismaService } from '../prisma/prisma.service';
import { PracticeAnalyticsController, practiceRange } from './practice-analytics.controller';

describe('Practice analytics (SQLite)', () => {
  let db: PrismaClient;
  let controller: PracticeAnalyticsController;
  beforeEach(async () => {
    db = await createTestDatabase();
    controller = new PracticeAnalyticsController(db as PrismaService);
    for (const [id, teamId] of [['p1', 'team_001'], ['p2', 'team_001'], ['unrecorded', 'team_001'], ['other', 'team_other']]) {
      await db.player.create({ data: { id, teamId, name: id, labels: [] } });
    }
    for (const [id, date, teamId] of [['mon', '2026-11-30', 'team_001'], ['fri', '2026-12-04', 'team_001'], ['sun', '2026-12-06', 'team_001'], ['out', '2026-12-07', 'team_001'], ['foreign', '2026-12-04', 'team_other']]) {
      await db.menu.create({ data: { id, date, teamId, title: id, location: '', bookmarkLabel: '全体', comment: '', rows: { create: { id: `row_${id}`, menuItemId: 'test', menuName: 'Test', startTime: '09:00', note: '' } } } });
    }
    for (const [id, playerId, rowId, pitches, swings] of [
      ['a', 'p1', 'row_mon', 20, null], ['b', 'p1', 'row_fri', 30, 0], ['c', 'p2', 'row_fri', null, 100],
      ['d', 'p2', 'row_sun', null, null], ['e', 'p1', 'row_out', 999, 999],
      ['f', 'other', 'row_fri', 888, 888], ['g', 'p1', 'row_foreign', 777, 777],
    ] as const) {
      await db.playerPracticeRecord.create({ data: { id, playerId, rowId, pitches, swings, memo: 'note' } });
    }
  });
  afterEach(async () => { await db.$disconnect(); });

  it('sums by practice date, including boundary days and excluding other teams', async () => {
    const data = await controller.get('week', '2026-12-04');
    expect([data.start, data.end]).toEqual(['2026-11-30', '2026-12-06']);
    expect(data.summary).toEqual({ recordCount: 4, activeDays: 3, activePlayers: 2, pitches: 50, swings: 100, pitchEntries: 2, swingEntries: 2 });
    expect(data.daily).toHaveLength(7);
    expect(data.daily.find(d => d.date === '2026-12-04')?.swings).toBe(100);
    expect(data.daily.find(d => d.date === '2026-12-01')?.pitches).toBeNull();
    expect(data.byPlayer.find(p => p.id === 'unrecorded')?.recordCount).toBe(0);
  });
  it('filters one player and keeps zero distinct from missing values', async () => {
    const data = await controller.get('week', '2026-12-04', 'p1');
    expect(data.summary.swings).toBe(0);
    expect(data.summary.swingEntries).toBe(1);
    expect(data.summary.recordCount).toBe(2);
    expect(data.byPlayer).toHaveLength(1);
    expect(data.daily.find(d => d.date === '2026-12-04')?.swings).toBe(0);
  });
  it('supports calendar-month filtering and empty periods', async () => {
    const month = await controller.get('month', '2026-12-04', 'p1');
    expect(month.summary.pitches).toBe(1029);
    expect(month.daily).toHaveLength(31);
    const empty = await controller.get('week', '2027-02-01');
    expect(empty.summary.pitches).toBeNull();
    expect(empty.summary.recordCount).toBe(0);
  });
  it('reflects edited/deleted records instead of cached totals', async () => {
    await db.playerPracticeRecord.update({ where: { id: 'b' }, data: { pitches: 40 } });
    expect((await controller.get('week', '2026-12-04')).summary.pitches).toBe(60);
    await db.playerPracticeRecord.delete({ where: { id: 'a' } });
    expect((await controller.get('week', '2026-12-04')).summary.pitches).toBe(40);
  });
  it('rejects invalid periods, dates and inaccessible players', async () => {
    await expect(controller.get('year', '2026-12-04')).rejects.toBeInstanceOf(BadRequestException);
    await expect(controller.get('week', '2026-02-30')).rejects.toBeInstanceOf(BadRequestException);
    await expect(controller.get('week', '2026-12-04', 'other')).rejects.toBeInstanceOf(NotFoundException);
  });
  it('handles Monday weeks across years and leap months', () => {
    expect(practiceRange('week', '2027-01-01').start).toBe('2026-12-28');
    expect(practiceRange('week', '2027-01-01').end).toBe('2027-01-03');
    expect(practiceRange('month', '2028-02-29').dates).toHaveLength(29);
  });
});
