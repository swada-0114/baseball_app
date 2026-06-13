# Baseball Suite

野球チーム向けの練習管理・運営支援アプリです。

練習予定の作成、テンプレート呼び出し、メニュー詳細の共有、実施記録、PDF表示までを一元管理するMVPとして開発しています。

## Tech Stack

- Frontend: React, TypeScript, Vite, React Router
- Backend: NestJS, Prisma
- Database: SQLite

## Implemented MVP

- 運営ダッシュボード
- 今日のメニュー判定
- 練習予定作成
- 練習予定編集・削除
- 予定テンプレート作成・呼び出し
- 練習メニュー詳細
- 実施記録作成・更新・削除
- 記録済みステータス表示
- PDF / 印刷用レイアウト

## Planned Features

- 選手管理
- カレンダー
- 出欠管理
- 練習量ランキング
- 筋トレ記録
- チーム設定

## Local Development

```bash
npm install
npm run start:dev -w backend
npm run dev -w frontend
```

Frontend:

```text
http://localhost:5173
```

Backend:

```text
http://localhost:3001
```

## Database

```bash
cd backend
npx prisma db push
npx prisma db seed
```

Environment files and local SQLite database files are intentionally excluded from Git.
