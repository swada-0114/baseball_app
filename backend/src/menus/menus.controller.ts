import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type PracticeRow = {
  id: string;
  startTime: string;
  menuItemId: string;
  menuName: string;
  note: string;
  sessionId: string | null;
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
};

type SaveMenuBody = {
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

function cleanRows(body: SaveMenuBody) {
  return (body.rows ?? []).filter((row) => row.startTime && row.menuName);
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
    })),
  };
}

@Controller('menus')
export class MenusController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async listMenus(): Promise<MenuListItem[]> {
    return await this.prisma.menu.findMany({
      select: { id: true, title: true, date: true, practiceType: true, bookmarkLabel: true },
      orderBy: [{ date: 'desc' }, { id: 'asc' }],
    });
  }

  @Post()
  async createMenu(@Body() body: SaveMenuBody): Promise<PracticeMenu> {
    const rows = cleanRows(body);

    const menu = await this.prisma.menu.create({
      data: {
        id: `menu_${Date.now()}`,
        teamId: 'team_001',
        title: body.title,
        date: body.date,
        location: body.location ?? '',
        practiceType: body.practiceType ?? '通常練習',
        bookmarkLabel: body.bookmarkLabel ?? '全体',
        comment: body.comment ?? '',
        rows: {
          create: rows.map((row, index) => ({
            id: `row_${Date.now()}_${index}`,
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
          include: { session: true },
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
          include: { session: true },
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
    const existing = await this.prisma.menu.findUnique({ where: { id: menuId } });
    if (!existing) throw new NotFoundException('Menu not found');

    const rows = cleanRows(body);

    await this.prisma.menuRow.deleteMany({ where: { menuId } });

    const menu = await this.prisma.menu.update({
      where: { id: menuId },
      data: {
        title: body.title,
        date: body.date,
        location: body.location ?? '',
        practiceType: body.practiceType ?? '通常練習',
        bookmarkLabel: body.bookmarkLabel ?? '全体',
        comment: body.comment ?? '',
        rows: {
          create: rows.map((row, index) => ({
            id: row.id && row.id.startsWith('row_') ? row.id : `row_${Date.now()}_${index}`,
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
          include: { session: true },
        },
      },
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
