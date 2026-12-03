import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { createTestDatabase } from '../testing/create-test-database';
import { PlayersController, validatePlayer } from './players.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('Players (SQLite)', () => {
  let db: PrismaClient;
  let controller: PlayersController;
  const player = { name: 'Test player', number: 0, grade: '2年生', position: '外野手', throws: '右', bats: '左', labels: ['A班', 'B班'] };

  beforeEach(async () => {
    db = await createTestDatabase();
    controller = new PlayersController(db as PrismaService);
  });
  afterEach(async () => { await db.$disconnect(); });

  it('persists multiple labels, updates the player and removes the player', async () => {
    const created = await controller.create(player);
    expect(created.number).toBe(0);
    expect(await controller.detail(created.id)).toEqual(created);
    expect((await controller.list())[0].labels).toEqual(['A班', 'B班']);
    const updated = await controller.update(created.id, { ...player, name: 'Edited player', number: null, labels: ['投手班'] });
    expect(updated.id).toBe(created.id);
    expect(updated.number).toBeNull();
    expect((await controller.list())[0].labels).toEqual(['投手班']);
    await controller.remove(created.id);
    await expect(controller.detail(created.id)).rejects.toBeInstanceOf(NotFoundException);
    expect(await controller.list()).toEqual([]);
  });

  it('does not list, edit or delete a player belonging to another team', async () => {
    const foreign = await db.player.create({ data: { ...player, id: 'foreign', teamId: 'team_other' } });
    await expect(controller.detail(foreign.id)).rejects.toBeInstanceOf(NotFoundException);
    expect(await controller.list()).toEqual([]);
    await expect(controller.update(foreign.id, player)).rejects.toBeInstanceOf(NotFoundException);
    await expect(controller.remove(foreign.id)).rejects.toBeInstanceOf(NotFoundException);
    expect(await db.player.count()).toBe(1);
  });

  it.each([
    { name: ' ' }, { number: -1 }, { number: 1.5 }, { number: '12' },
    { labels: 'A班' }, { labels: ['A班 / B班'] }, { labels: ['a'.repeat(31)] },
    { position: 'unknown' }, { grade: 'unknown' }, { bats: 'unknown' },
  ])('rejects invalid player fields: %j', async patch => {
    expect(() => controller.create({ ...player, ...patch })).toThrow(BadRequestException);
    expect(await db.player.count()).toBe(0);
  });

  it('trims and deduplicates labels', () => {
    expect(validatePlayer({ ...player, labels: [' A班 ', 'A班'] }).labels).toEqual(['A班']);
  });
});
