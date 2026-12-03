# Dugout Manager

野球チーム向けの練習管理・運営支援Webアプリです。

現場で発生しやすい「練習予定の共有」「実施記録の蓄積」「メニューのテンプレート化」「チーム内での情報共有」を一元管理することを目的に、MVPとして開発しています。

現在は、練習予定の作成から対象選手に合うメニューの表示、選手別記録の入力・履歴確認、週次・月次の練習量集計までを実装しています。将来的には試合記録、スコアブック、AIコーチングへ拡張する予定です。

開発中のMVPです。ログイン・権限管理・複数チーム運用は未実装で、本格導入による効果測定はまだ行っていません。

## Screenshots

以下は初期MVPの画面例です。現在のコードには選手管理・選手別記録・カレンダーも含まれます。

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
- 朝練・夜練などの種別、複数の対象ラベル
- 編集時の実施記録保持、記録済み行の削除確認、保存失敗時のロールバック

### Calendar

- 月間カレンダー、前月・翌月・今日への移動
- 日付別の予定を開始時刻順に表示
- 選択日を引き継いだ予定作成、予定の詳細・編集への移動
- カレンダーと過去の予定一覧の切り替え

### Player Management

- 選手の登録・編集・削除・検索
- 名前、背番号、学年、ポジション、投打、複数ラベルのDB保存
- 端末ごとのホーム表示選手の選択（ログインではありません）
- 選手のポジション・学年・ラベルに応じた対象メニュー判定
- 選手詳細にプロフィール・週次／月次集計・直近5件の記録を集約
- 選手詳細から全履歴と記録入力画面への移動

### Practice Analytics

- 週次（月曜始まり）・月次の投球数／スイング数集計
- 日別棒グラフと集計表、選手別一覧・並べ替え
- 期間移動、日付指定、選手絞り込み
- 選手別記録の更新・削除をDBから再集計して反映
- 未入力と0を区別した表示（自由記述の旧形式記録は数値集計対象外）
- 練習量の可視化であり、疲労・ケガのリスクを判定するものではありません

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
- 登録選手と練習メニューを紐付けた投球数・スイング数・個人メモ
- 選手別記録の保存・更新・削除、選手ごとの履歴確認
- 未入力と0回を区別した数値保存
- 個人記録がある選手の削除防止

### PDF / Print

- 印刷専用レイアウト
- A4出力を想定した表示
- 画面スクリーンショットではなく、共有用の印刷レイアウトを生成

## Planned Features

### Team Operations

- ログイン・役割別の権限管理
- 複数チームへの対応
- 出欠管理

### Game Record / Scorebook

- 試合結果入力
- 簡易スコアブック
- 打席結果
- 投手成績
- 場面別成績
- 選手別成績への自動反映

### Analytics

- 個人目標との比較、レポート出力
- 練習強度なども含めた負荷の可視化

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

- 自動テストはバックエンド44件、フロントエンドの日付処理4件です。
- テスト: `npm test -w backend -- --runInBand` / `npm test -w frontend`
- ビルド: `npm run build -w backend` / `npm run build -w frontend`

- `.env` and local SQLite database files are excluded from Git.
- The current version is an MVP for portfolio and job-hunting use.
- The app is not yet deployed; GitHub currently provides the source code and screenshots.
