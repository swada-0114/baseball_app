import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, Post, Put } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

const teamId = 'team_001';
export function validatePlayer(body: unknown) {
  if (!body || typeof body !== 'object') throw new BadRequestException('選手情報を入力してください。');
  const data = body as Record<string, unknown>;
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  if (!name || name.length > 60) throw new BadRequestException('名前を60文字以内で入力してください。');
  const number = data.number ?? null;
  if (number !== null && (typeof number !== 'number' || !Number.isInteger(number) || number < 0 || number > 999)) {
    throw new BadRequestException('背番号は0〜999の整数で入力してください。');
  }
  const field = (key: string, options: string[], fallback: string) => {
    const value = data[key] ?? fallback;
    if (typeof value !== 'string' || !options.includes(value)) throw new BadRequestException(`${key}の選択が不正です。`);
    return value;
  };
  if (!Array.isArray(data.labels) || data.labels.length > 20 || data.labels.some(label => typeof label !== 'string' || !label.trim() || label.trim().length > 30 || /[、,／/・\s]/.test(label.trim()))) {
    throw new BadRequestException('ラベルは区切り文字を含まない30文字以内の文字列で、20個まで指定してください。');
  }
  return {
    name, number: number as number | null,
    grade: field('grade', ['', '1年生', '2年生', '3年生', '4年生', '社会人', 'その他'], ''),
    position: field('position', ['', '投手', '捕手', '内野手', '外野手'], ''),
    throws: field('throws', ['右', '左', '両'], '右'),
    bats: field('bats', ['右', '左', '両'], '右'),
    labels: [...new Set((data.labels as string[]).map(label => label.trim()))],
  };
}

@Controller('players')
export class PlayersController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list() { return this.prisma.player.findMany({ where: { teamId }, orderBy: [{ name: 'asc' }, { id: 'asc' }] }); }

  @Get(':id')
  async detail(@Param('id') id: string) {
    const player = await this.prisma.player.findFirst({ where: { id, teamId } });
    if (!player) throw new NotFoundException('選手が見つかりません。');
    return player;
  }

  @Post()
  create(@Body() body: unknown) {
    return this.prisma.player.create({ data: { ...validatePlayer(body), id: `player_${randomUUID()}`, teamId } });
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: unknown) {
    const data = validatePlayer(body);
    const result = await this.prisma.player.updateMany({ where: { id, teamId }, data });
    if (!result.count) throw new NotFoundException('選手が見つかりません。');
    return this.prisma.player.findUniqueOrThrow({ where: { id } });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    try {
      const result = await this.prisma.player.deleteMany({ where: { id, teamId } });
      if (!result.count) throw new NotFoundException('選手が見つかりません。');
      return { ok: true };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') throw new ConflictException('実施記録がある選手は削除できません。記録を確認してください。');
      throw e;
    }
  }
}
