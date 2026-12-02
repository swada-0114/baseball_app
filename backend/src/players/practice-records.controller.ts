import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Put, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

const teamId = 'team_001';
const include = { player: { select: { id: true, name: true, number: true } }, row: { include: { menu: true } } };

export function validateRecord(body: unknown) {
  if (!body || typeof body !== 'object') throw new BadRequestException('記録を入力してください。');
  const data = body as Record<string, unknown>;
  if (typeof data.rowId !== 'string' || !data.rowId || typeof data.playerId !== 'string' || !data.playerId) throw new BadRequestException('メニューと選手を選択してください。');
  const count = (key: string) => {
    const value = data[key] ?? null;
    if (value !== null && (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 10000)) throw new BadRequestException('球数・スイング数は0〜10000の整数で入力してください。');
    return value as number | null;
  };
  const pitches = count('pitches');
  const swings = count('swings');
  const memo = data.memo ?? '';
  if (typeof memo !== 'string' || memo.length > 2000) throw new BadRequestException('メモは2000文字以内で入力してください。');
  if (pitches === null && swings === null && !memo.trim()) throw new BadRequestException('球数・スイング数・メモのいずれかを入力してください。');
  return { rowId: data.rowId, playerId: data.playerId, pitches, swings, memo: memo.trim() };
}

@Controller('practice-records')
export class PracticeRecordsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list(@Query('rowId') rowId?: string, @Query('playerId') playerId?: string) {
    if (!rowId && !playerId) throw new BadRequestException('メニューまたは選手を指定してください。');
    return this.prisma.playerPracticeRecord.findMany({
      where: { ...(rowId ? { rowId } : {}), ...(playerId ? { playerId } : {}), player: { teamId }, row: { menu: { teamId } } },
      include, orderBy: [{ row: { menu: { date: 'desc' } } }, { row: { startTime: 'desc' } }, { updatedAt: 'desc' }],
    });
  }

  @Put()
  async save(@Body() body: unknown) {
    const data = validateRecord(body);
    return this.prisma.$transaction(async tx => {
      const player = await tx.player.findFirst({ where: { id: data.playerId, teamId } });
      const row = await tx.menuRow.findFirst({ where: { id: data.rowId, menu: { teamId } } });
      if (!player || !row) throw new NotFoundException('選手または練習メニューが見つかりません。');
      return tx.playerPracticeRecord.upsert({
        where: { rowId_playerId: { rowId: data.rowId, playerId: data.playerId } },
        create: { ...data, id: `record_${randomUUID()}` },
        update: { pitches: data.pitches, swings: data.swings, memo: data.memo }, include,
      });
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    const result = await this.prisma.playerPracticeRecord.deleteMany({ where: { id, player: { teamId }, row: { menu: { teamId } } } });
    if (!result.count) throw new NotFoundException('記録が見つかりません。');
    return { ok: true };
  }
}
