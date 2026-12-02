import {
  Body,
  BadRequestException,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

type PracticeRow = {
  id: string;
  startTime: string;
  menuItemId: string;
  menuName: string;
  note: string;
  sessionId: string | null;
  playerRecordCount: number;
};

type PracticeMenu = {
  id: string;
  teamId: string;
  title: string;
  date: string;
  location: string;
  practiceType: string;
  targetGroupIds: string[];
  bookmarkLabel: string;
  comment: string;
  rows: PracticeRow[];
};

type MenuListItem = {
  id: string;
  title: string;
  date: string;
  practiceType: string;
  bookmarkLabel: string;
  location: string;
  startTime: string | null;
};

type SaveMenuBody = {
  confirmedDeletedRowIds?: string[];
  title: string;
  date: string;
  location?: string;
  practiceType?: string;
  bookmarkLabel?: string;
  comment?: string;
  rows: Array<{
    id?: string;
    startTime: string;
    menuName: string;
    note?: string;
  }>;
};

function validateMenu(body: SaveMenuBody) {
  if (!body || typeof body.title !== 'string' || !body.title.trim() || body.title.length > 200 ||
      typeof body.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    throw new BadRequestException('タイトルと正しい日付を入力してください。');
  }
  const day = new Date(`${body.date}T12:00:00Z`);
  if (Number.isNaN(day.getTime()) || day.getUTCFullYear() < 1 || day.toISOString().slice(0, 10) !== body.date) {
    throw new BadRequestException('存在する日付を指定してください。');
  }
  for (const value of [body.location, body.practiceType, body.bookmarkLabel, body.comment]) {
    if (value !== undefined && typeof value !== 'string') throw new BadRequestException('予定の入力形式が不正です。');
  }
  if (!Array.isArray(body.rows) || !body.rows.length || body.rows.length > 200 || body.rows.some(row =>
    !row || typeof row.startTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(row.startTime) ||
    typeof row.menuName !== 'string' || !row.menuName.trim() ||
    (row.id !== undefined && (typeof row.id !== 'string' || !row.id)) ||
    (row.note !== undefined && typeof row.note !== 'string')
  )) throw new BadRequestException('各行に正しい開始時刻とメニュー名を入力してください。');
  if (body.confirmedDeletedRowIds !== undefined && (!Array.isArray(body.confirmedDeletedRowIds) || body.confirmedDeletedRowIds.some(id => typeof id !== 'string'))) {
    throw new BadRequestException('削除対象の指定が不正です。');
  }
}

function menuToDto(menu: any): PracticeMenu {
  return {
    id: menu.id,
    teamId: menu.teamId,
    title: menu.title,
    date: menu.date,
    location: menu.location,
    practiceType: menu.practiceType ?? '通常練習',
    bookmarkLabel: menu.bookmarkLabel,
    comment: menu.comment,
    targetGroupIds: [],
    rows: menu.rows.map((row: any) => ({
      id: row.id,
      startTime: row.startTime,
      menuItemId: row.menuItemId,
      menuName: row.menuName,
      note: row.note,
      sessionId: row.session?.id ?? null,
      playerRecordCount: row._count?.playerRecords ?? 0,
    })),
  };
}

@Controller('menus')
export class MenusController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async listMenus(): Promise<MenuListItem[]> {
    const menus = await this.prisma.menu.findMany({
      select: { id: true, title: true, date: true, practiceType: true, bookmarkLabel: true, location: true, rows: { select: { startTime: true }, orderBy: { startTime: 'asc' }, take: 1 } },
      orderBy: [{ date: 'desc' }, { id: 'asc' }],
    });
    return menus.map(({ rows, ...menu }) => ({ ...menu, startTime: rows[0]?.startTime ?? null }));
  }

  @Post()
  async createMenu(@Body() body: SaveMenuBody): Promise<PracticeMenu> {
    validateMenu(body);
    const rows = body.rows;

    const menu = await this.prisma.menu.create({
      data: {
        id: `menu_${randomUUID()}`,
        teamId: 'team_001',
        title: body.title,
        date: body.date,
        location: body.location ?? '',
        practiceType: body.practiceType ?? '通常練習',
        bookmarkLabel: body.bookmarkLabel ?? '全体',
        comment: body.comment ?? '',
        rows: {
          create: rows.map((row, index) => ({
            id: `row_${randomUUID()}`,
            startTime: row.startTime,
            menuItemId: `custom_${index}`,
            menuName: row.menuName,
            note: row.note ?? '',
          })),
        },
      },
      include: {
        rows: {
          orderBy: { startTime: 'asc' },
          include: { session: true, _count: { select: { playerRecords: true } } },
        },
      },
    });

    return menuToDto(menu);
  }

  @Get(':menuId')
  async getMenu(@Param('menuId') menuId: string): Promise<PracticeMenu> {
    const menu = await this.prisma.menu.findUnique({
      where: { id: menuId },
      include: {
        rows: {
          orderBy: { startTime: 'asc' },
          include: { session: true, _count: { select: { playerRecords: true } } },
        },
      },
    });

    if (!menu) throw new NotFoundException('Menu not found');
    return menuToDto(menu);
  }

  @Put(':menuId')
  async updateMenu(
    @Param('menuId') menuId: string,
    @Body() body: SaveMenuBody,
  ): Promise<PracticeMenu> {
    validateMenu(body);
    const rows = body.rows;
    const menu = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.menu.findUnique({
        where: { id: menuId },
        include: { rows: { include: { session: true, _count: { select: { playerRecords: true } } } } },
      });
      if (!existing) throw new NotFoundException('Menu not found');
      const existingIds = new Set(existing.rows.map(row => row.id));
      const incomingIds = rows.flatMap(row => row.id ? [row.id] : []);
      if (new Set(incomingIds).size !== incomingIds.length || incomingIds.some(id => !existingIds.has(id))) {
        throw new BadRequestException('予定に属さない行、または重複した行が含まれています。再読み込みしてください。');
      }
      const keptIds = new Set(incomingIds);
      const removed = existing.rows.filter(row => !keptIds.has(row.id));
      if (removed.some(row => (row.session || row._count.playerRecords > 0) && !body.confirmedDeletedRowIds?.includes(row.id))) {
        throw new ConflictException('記録済みの行が削除対象です。再読み込みし、実施記録の削除を確認してください。');
      }
      await tx.menuRow.deleteMany({ where: { menuId, id: { in: removed.map(row => row.id) } } });
      for (const [index, row] of rows.entries()) {
        const data = { startTime: row.startTime, menuName: row.menuName, note: row.note ?? '' };
        if (row.id) {
          await tx.menuRow.update({ where: { id: row.id }, data });
        } else {
          await tx.menuRow.create({ data: { ...data, id: `row_${randomUUID()}`, menuId, menuItemId: `custom_${index}` } });
        }
      }
      return tx.menu.update({
      where: { id: menuId },
      data: {
        title: body.title,
        date: body.date,
        location: body.location ?? '',
        practiceType: body.practiceType ?? '通常練習',
        bookmarkLabel: body.bookmarkLabel ?? '全体',
        comment: body.comment ?? '',
      },
      include: {
        rows: {
          orderBy: { startTime: 'asc' },
          include: { session: true, _count: { select: { playerRecords: true } } },
        },
      },
      });
    });

    return menuToDto(menu);
  }

  @Delete(':menuId')
  async deleteMenu(@Param('menuId') menuId: string) {
    const existing = await this.prisma.menu.findUnique({ where: { id: menuId } });
    if (!existing) throw new NotFoundException('Menu not found');

    await this.prisma.menu.delete({ where: { id: menuId } });
    return { ok: true };
  }
}
