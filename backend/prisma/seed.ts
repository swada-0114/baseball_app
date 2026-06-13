import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.menu.upsert({
    where: { id: "menu_001" },
    update: {
      teamId: "team_001",
      title: "朝練: 守備連携と打撃基礎",
      date: "2026-06-13",
      location: "第一グラウンド",
      bookmarkLabel: "全体",
      comment: "集合は開始10分前。守備連携後、班別に打撃メニューへ移行。",
    },
    create: {
      id: "menu_001",
      teamId: "team_001",
      title: "朝練: 守備連携と打撃基礎",
      date: "2026-06-13",
      location: "第一グラウンド",
      bookmarkLabel: "全体",
      comment: "集合は開始10分前。守備連携後、班別に打撃メニューへ移行。",
      rows: {
        create: [
          { id: "row_101", startTime: "06:30", menuItemId: "mi_warmup", menuName: "動的アップ", note: "股関節と肩甲骨を重点的に確認" },
          { id: "row_102", startTime: "06:45", menuItemId: "mi_catch", menuName: "キャッチボール", note: "距離を伸ばしながら送球フォームを確認" },
          { id: "row_103", startTime: "07:05", menuItemId: "mi_defense", menuName: "内外野連携", note: "中継プレーと声かけを徹底" },
          { id: "row_104", startTime: "07:35", menuItemId: "mi_tee", menuName: "ティーバッティング", note: "逆方向と強いゴロをテーマに実施" },
        ],
      },
    },
  });

  await prisma.menu.upsert({
    where: { id: "menu_002" },
    update: {
      teamId: "team_001",
      title: "夕練: 投手強化メニュー",
      date: "2026-06-14",
      location: "ブルペン",
      bookmarkLabel: "投手",
      comment: "球数と疲労度を記録し、翌日の調整メニューに反映する。",
    },
    create: {
      id: "menu_002",
      teamId: "team_001",
      title: "夕練: 投手強化メニュー",
      date: "2026-06-14",
      location: "ブルペン",
      bookmarkLabel: "投手",
      comment: "球数と疲労度を記録し、翌日の調整メニューに反映する。",
      rows: {
        create: [
          { id: "row_201", startTime: "18:30", menuItemId: "mi_warmup", menuName: "肩まわりアップ", note: "チューブと軽い遠投" },
          { id: "row_202", startTime: "18:45", menuItemId: "mi_pitch", menuName: "ブルペン投球", note: "球種別の制球と球数を記録" },
          { id: "row_203", startTime: "19:25", menuItemId: "mi_fielding", menuName: "投内連携", note: "バント処理と一塁送球" },
          { id: "row_204", startTime: "19:45", menuItemId: "mi_cool", menuName: "クールダウン", note: "肩肘の状態をメモ" },
        ],
      },
    },
  });

  const rows = [
    { id: "row_101", menuId: "menu_001", startTime: "06:30", menuItemId: "mi_warmup", menuName: "動的アップ", note: "股関節と肩甲骨を重点的に確認" },
    { id: "row_102", menuId: "menu_001", startTime: "06:45", menuItemId: "mi_catch", menuName: "キャッチボール", note: "距離を伸ばしながら送球フォームを確認" },
    { id: "row_103", menuId: "menu_001", startTime: "07:05", menuItemId: "mi_defense", menuName: "内外野連携", note: "中継プレーと声かけを徹底" },
    { id: "row_104", menuId: "menu_001", startTime: "07:35", menuItemId: "mi_tee", menuName: "ティーバッティング", note: "逆方向と強いゴロをテーマに実施" },
    { id: "row_201", menuId: "menu_002", startTime: "18:30", menuItemId: "mi_warmup", menuName: "肩まわりアップ", note: "チューブと軽い遠投" },
    { id: "row_202", menuId: "menu_002", startTime: "18:45", menuItemId: "mi_pitch", menuName: "ブルペン投球", note: "球種別の制球と球数を記録" },
    { id: "row_203", menuId: "menu_002", startTime: "19:25", menuItemId: "mi_fielding", menuName: "投内連携", note: "バント処理と一塁送球" },
    { id: "row_204", menuId: "menu_002", startTime: "19:45", menuItemId: "mi_cool", menuName: "クールダウン", note: "肩肘の状態をメモ" },
  ];

  for (const row of rows) {
    await prisma.menuRow.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
