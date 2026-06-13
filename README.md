# Dugout Manager

野球チーム向けの練習管理・運営支援Webアプリです。

現場で発生しやすい「練習予定の共有」「実施記録の蓄積」「メニューのテンプレート化」「チーム内での情報共有」を一元管理することを目的に、MVPとして開発しています。

単なる予定表ではなく、将来的には試合記録、スコアブック、選手管理、練習量分析、AIコーチングまで拡張できる運営プラットフォームを目指しています。

## Screenshots

### Home

| Today | Tools | Pro |
| --- | --- | --- |
| <img src="docs/images/home-today.png" width="220" alt="Today tab screenshot" /> | <img src="docs/images/home-tools.png" width="220" alt="Tools tab screenshot" /> | <img src="docs/images/home-pro.png" width="220" alt="Pro tab screenshot" /> |

### Menu Detail

<img src="docs/images/menu-detail.png" width="260" alt="Menu detail screenshot" />

## Concept

実際の野球部・クラブチーム運営では、練習メニュー、出欠、選手ごとの記録、試合結果、共有資料が分散しやすいという課題があります。

このアプリでは、監督・マネージャー・選手が同じ情報を見ながら、練習計画から記録、共有、分析までつなげられる状態を目指しています。

## Implemented Features

### Home Dashboard

- スマホアプリ風の3タブ構成
  - `Today`: 今日の練習、今日のメニュー、実施記録、予定作成
  - `Tools`: 試合記録、スコアブック、練習量分析、専門記録、筋トレ記録など
  - `Pro`: 詳細スコアブック、AIコーチング、広告削除、サブスク設計
- チーム名・ユーザー名・役職の表示
- フォレストグリーン × クリームを基調にした野球チーム向けUI
- Freeプラン広告バナーのUIモック

### Practice Menu

- 練習メニュー一覧取得
- 練習メニュー詳細表示
- 練習メニュー作成
- 練習メニュー編集
- 練習メニュー削除
- 今日のメニュー判定
- メニュー行ごとの実施記録状態表示

### Template

- 予定作成時のテンプレート呼び出し
- 作成した練習メニューのテンプレート化
- テンプレート名を付けて保存
- 再利用しやすい練習メニュー作成導線

### Practice Record

- メニュー行ごとの実施記録作成
- 実施記録更新
- 実施記録削除
- DB永続化
- 投手・打撃・コンディションなどの専門記録を想定した入力UI

### PDF / Print

- 印刷専用レイアウト
- A4出力を想定した表示
- 画面スクリーンショットではなく、共有用の印刷レイアウトを生成

## Planned Features

### Player Management

- 名前
- 背番号
- 学年
- ポジション
- 投打
- グループ
- 練習記録・試合記録との紐づけ

### Game Record / Scorebook

- 試合結果入力
- 簡易スコアブック
- 打席結果
- 投手成績
- 場面別成績
- 選手別成績への自動反映

### Analytics

- 週次・月次の練習量推移
- 練習量ランキング
- 選手別レポート
- 投球数・スイング数などの負荷管理

### AI Coaching

- 練習内容と試合結果の相関分析
- 選手ごとの変化や課題の言語化
- 個別フィードバック
- 試合後・月次のコーチングレポート

### Subscription Model

- チーム単位のサブスクリプション
- 人数レンジ制の料金設計
- Starter: 広告削除
- Team Pro: 詳細スコアブック、個人成績
- AI Coach: AI分析、個別フィードバック

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- React Router

### Backend

- NestJS
- Prisma
- SQLite

### Database

- Prisma Migrate
- Prisma Seed
- SQLiteによるローカル永続化

## Architecture

```text
baseball-suite
├─ frontend  React / TypeScript / Vite
├─ backend   NestJS / Prisma
└─ prisma    DB schema and migrations
```

## Local Development

Install dependencies:

```bash
npm install
```

Start backend:

```bash
npm run start:dev -w backend
```

Start frontend:

```bash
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

## Database Setup

```bash
cd backend
npx prisma generate
npx prisma migrate dev
npx prisma db seed
```

## Notes

- `.env` and local SQLite database files are excluded from Git.
- The current version is an MVP for portfolio and job-hunting use.
- The app is not yet deployed; GitHub currently provides the source code and screenshots.
