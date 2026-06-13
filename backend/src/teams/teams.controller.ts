import { Controller, Get, Param, Query } from '@nestjs/common';

type MiniRow = { startTime: string; menuName: string };

type MenuListItem = {
  id: string;
  title: string;
  date: string;          // YYYY-MM-DD
  location?: string;
  targetGroupIds: string[];
  bookmarkLabel: string; // "全体" / "A" / "投手" など
  startTime: string;     // HH:MM
  miniRows: MiniRow[];   // 先頭3行
  rowCount: number;
};

@Controller('teams/:teamId')
export class TeamsController {
  @Get('menus')
  getMenusByDate(
    @Param('teamId') teamId: string,
    @Query('date') date?: string,
  ): { date: string; menus: MenuListItem[] } {
    // MVP: 仮データ（DBは後で）
    const resolvedDate = date ?? '2025-12-12';

    const menus: MenuListItem[] = [
      {
        id: 'menu_001',
        title: '朝練',
        date: resolvedDate,
        location: '室内',
        targetGroupIds: ['group_all'],
        bookmarkLabel: '全体',
        startTime: '06:30',
        miniRows: [
          { startTime: '06:30', menuName: 'アップ' },
          { startTime: '06:40', menuName: 'キャッチボール' },
          { startTime: '07:00', menuName: 'ティー' },
        ],
        rowCount: 8,
      },
      {
        id: 'menu_002',
        title: '夜練（投手）',
        date: resolvedDate,
        location: 'ブルペン',
        targetGroupIds: ['group_pitcher'],
        bookmarkLabel: '投手',
        startTime: '18:30',
        miniRows: [
          { startTime: '18:30', menuName: 'アップ' },
          { startTime: '18:45', menuName: 'ピッチング' },
          { startTime: '19:30', menuName: 'クールダウン' },
        ],
        rowCount: 6,
      },
    ];

    // teamId は今は未使用（後でDBで絞り込みに使う）
    void teamId;

    return { date: resolvedDate, menus };
  }
}
