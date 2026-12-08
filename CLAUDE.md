# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MoodPick — 気分で映画・ドラマを選ぶウォッチリストPWA。Next.js PWA。

## Commands

| コマンド | 用途 |
|---------|------|
| `pnpm dev` | 開発サーバー起動（Turbopack） |
| `pnpm build` | 本番ビルド（Serwist SW含む） |
| `pnpm check` | Biome lint + format 一括実行 |
| `pnpm test` | Vitest 全テスト実行 |
| `pnpm test:e2e` | Playwright E2E テスト |
| `pnpm db:generate` | `src/db/schema.ts` から D1 マイグレーションを生成 |
| `pnpm db:migrate:local` / `pnpm db:migrate:remote` | D1 マイグレーションを適用 |
| `pnpm build:cloudflare` / `pnpm preview` | Workers 向けビルド / ローカル確認 |

単一テスト実行: `pnpm vitest run src/__tests__/ファイル名.test.tsx`

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack) / React 19 / TypeScript strict
- **Styling**: Tailwind CSS v4 (CSS-first `@theme`, PostCSS)
- **Database/Auth**: Cloudflare D1 (Drizzle ORM) + Better Auth (Google ログインのみ) / R2 (アバター)
- **Hosting**: Cloudflare Workers (OpenNext)。main へのマージで Workers Builds が自動デプロイ
- **External API**: TMDb API (API Routeでプロキシ)
- **State**: React Query (クライアント側キャッシュ)
- **PWA**: Serwist (Service Worker)
- **Linter/Formatter**: Biome (ESLint/Prettier不使用)
- **Testing**: Vitest + Playwright
- **UI**: Radix UI + Lucide Icons

## Directory Structure

```
src/
├── app/
│   ├── (auth)/             # 未認証ユーザー向け
│   ├── (main)/             # 認証必須の保護ルート（ボトムナビ付き）
│   ├── api/tmdb/           # TMDb APIプロキシ
│   └── sw.ts               # Service Worker
├── components/             # 共通UIコンポーネント
├── constants/              # 定数
├── context/                # AuthContext
├── hooks/                  # カスタムフック
├── lib/
│   ├── auth/               # Better Auth (server.ts, client.ts)
│   ├── rpc/                # /api/rpc のクライアント
│   ├── server/             # RPC ハンドラー, サーバー共通処理
│   ├── tmdb/               # client.ts, server.ts, mappers.ts
│   └── watchlist/          # api.ts (DI対応), mappers.ts, query-keys.ts
├── test/                   # テストヘルパー
└── types/                  # index.ts, database.ts (Drizzle から導出), tmdb.ts
```

## Key Patterns

| パターン | 概要 | 詳細参照 |
|---------|------|---------|
| DBアクセス | クライアント → `/api/rpc` → `src/lib/*/repository.ts` (ログインユーザーで絞る) | `architecture.md` |
| データ取得 | Client: React Query + `/api/rpc` | `architecture.md` |
| TMDbプロキシ | `/api/tmdb/*` 経由でAPIキー隠蔽 | `architecture.md` |
| Auth | Better Auth。Middleware は Cookie の有無でリダイレクトのみ | `architecture.md` |
| 型の導出 | Drizzle スキーマ / `z.infer` を Single Source of Truth | `typescript-rules.md` |
| 楽観的更新 | `useTransition` + `useOptimistic` | `react-form-patterns.md` |
| パスエイリアス | `@/*` → `src/*` | - |

## Rules Reference

| ルールファイル | 内容 |
|---------------|------|
| `architecture.md` | ルートグループ、Auth Flow、データ取得、PWA |
| `coding-standards.md` | Biome設定、テーマ、Import順序、Bash |
| `typescript-rules.md` | 型厳格さ、Single Source of Truth |
| `react-form-patterns.md` | useTransition + useOptimistic パターン |
| `quality-checks.md` | Batch完了時の必須チェック手順 |

すべてのルールファイルは `.claude/rules/` に配置。

## Skills Reference

| スキル | 用途 |
|--------|------|
| `/commit` | Conventional Commits形式でコミット |
| `/codex-debate` | Codex CLIとのクロスレビュー |
| `/resolve-issue` | GitHub Issue対応ワークフロー |
| `/idea` | GitHub Issueとしてアイディア起票 |
| `/tdd` | TDD（テスト駆動開発）で実装 |

## UI用語 (日本語)

- ステータス名: **見たい** / **視聴中** / **見た** (「観」は使わない)
- CTA: **「今すぐ見る」**
- 気分タグ5種: **興奮 / 切ない / 笑い / 思考 / まったり**
- アクション: **「見たいに追加」** (「ウォッチリスト」は使わない)

## Progress Management

実装の進捗は `PROGRESS.md` で管理。タスクの着手・完了時に更新。新機能は Phase 順に進め、既存の `src/lib/watchlist/` パターン (DI + React Query) を踏襲。

## Environment Variables

Worker のシークレット (Cloudflare ダッシュボード → mood-pick → 設定 → 変数とシークレット。ローカルは `.dev.vars`):

```
BETTER_AUTH_SECRET    # Better Auth の署名用ランダム文字列
GOOGLE_CLIENT_ID      # Google OAuth クライアント
GOOGLE_CLIENT_SECRET  # Google OAuth クライアント
ALLOWED_EMAILS        # ログインを許可するメールアドレス (カンマ区切り)
TMDB_API_KEY          # TMDb APIキー (サーバー専用、NEXT_PUBLIC_ 不可)
```

`BETTER_AUTH_URL` は `wrangler.jsonc` の `vars`。D1 (`DB`) と R2 (`AVATARS`) は `wrangler.jsonc` のバインディング。
