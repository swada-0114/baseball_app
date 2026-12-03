import { BadRequestException, Controller, Get, NotFoundException, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const teamId = 'team_001';
const key = (date: Date) => date.toISOString().slice(0, 10);

export function practiceRange(period: string, anchor: string) {
  if (!['week', 'month'].includes(period) || !/^\d{4}-\d{2}-\d{2}$/.test(anchor)) throw new BadRequestException('週または月と、正しい基準日を指定してください。');
  const date = new Date(`${anchor}T12:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.getUTCFullYear() < 1 || key(date) !== anchor) throw new BadRequestException('存在する日付を指定してください。');
  const start = new Date(date);
  const end = new Date(date);
  if (period === 'week') {
    start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
    end.setTime(start.getTime()); end.setUTCDate(end.getUTCDate() + 6);
  } else {
    start.setUTCDate(1);
    end.setUTCMonth(end.getUTCMonth() + 1, 0);
  }
  if (!/^\d{4}-/.test(key(start)) || !/^\d{4}-/.test(key(end)) || start.getUTCFullYear() < 1) throw new BadRequestException('対象期間が日付の範囲外です。');
  const dates: string[] = [];
  for (const day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) dates.push(key(day));
  return { period, start: key(start), end: key(end), dates };
}

type RecordForSummary = { playerId: string; pitches: number | null; swings: number | null; row: { menu: { date: string } } };
export function summarize(records: RecordForSummary[]) {
  const pitchValues = records.filter(r => r.pitches !== null);
  const swingValues = records.filter(r => r.swings !== null);
  return {
    recordCount: records.length,
    activeDays: new Set(records.map(r => r.row.menu.date)).size,
    activePlayers: new Set(records.map(r => r.playerId)).size,
    pitches: pitchValues.length ? pitchValues.reduce((sum, r) => sum + r.pitches!, 0) : null,
    swings: swingValues.length ? swingValues.reduce((sum, r) => sum + r.swings!, 0) : null,
    pitchEntries: pitchValues.length,
    swingEntries: swingValues.length,
  };
}

@Controller('analytics/practice')
export class PracticeAnalyticsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async get(@Query('period') period = 'week', @Query('date') date?: string, @Query('playerId') playerId?: string) {
    const anchor = date ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const range = practiceRange(period, anchor);
    return this.prisma.$transaction(async tx => {
      const players = await tx.player.findMany({ where: { teamId }, select: { id: true, name: true, number: true, position: true, grade: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }] });
      if (playerId && !players.some(p => p.id === playerId)) throw new NotFoundException('選手が見つかりません。');
      const records = await tx.playerPracticeRecord.findMany({
        where: { ...(playerId ? { playerId } : {}), player: { teamId }, row: { menu: { teamId, date: { gte: range.start, lte: range.end } } } },
        select: { playerId: true, pitches: true, swings: true, row: { select: { menu: { select: { date: true } } } } },
      });
      return {
        period, start: range.start, end: range.end, playerId: playerId ?? null,
        players, summary: summarize(records),
        daily: range.dates.map(day => ({ date: day, ...summarize(records.filter(r => r.row.menu.date === day)) })),
        byPlayer: players.filter(p => !playerId || p.id === playerId).map(player => ({ ...player, ...summarize(records.filter(r => r.playerId === player.id)) })),
      };
    });
  }
}
