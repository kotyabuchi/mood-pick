# アーキテクチャ

## Route Groups

- `src/app/(main)/` — 認証必須の保護ルート。`layout.tsx` に `AppNavigation` (ボトムナビ)
- `src/app/(auth)/` — 未認証ユーザー向け。認証済みなら `/` へリダイレクト
- `src/app/api/tmdb/` — TMDb APIプロキシ (TMDB_API_KEYをサーバー側で隠蔽)

## Auth Flow

Better Auth (`src/lib/auth/server.ts`、Google ログインのみ)。`ALLOWED_EMAILS` に無いメールはユーザー作成時に拒否。
Middleware (`src/middleware.ts`) はセッション Cookie の有無だけでリダイレクトする (DB は引かない)。Cookie の正当性は `/api/*` 側で毎回確認する。

- 未認証 → `/login` へリダイレクト
- 認証済みが auth ページにアクセス → `/` へリダイレクト
- Public routes: `/login`, `/offline`, `/~offline`, `/api/` (`/api/*` は各ルートで認証確認)

## Data Fetching

| コンテキスト | 方法 |
|-------------|------|
| Client Components | React Query + `src/lib/*/api.ts` (RPC 関数を DI)。`/api/rpc` → `src/lib/server/rpc.ts` → `src/lib/*/repository.ts` (旧 RLS 相当にログインユーザーで絞る)。Query Key は `src/lib/*/query-keys.ts` |
| TMDb | クライアントから `/api/tmdb/*` を fetch → サーバー側で TMDB_API_KEY 付与 |

## Key Libraries

| ディレクトリ | 責務 |
|---|---|
| `src/db/` | Drizzle スキーマ (D1)。マイグレーションは `drizzle/migrations/` |
| `src/lib/auth/` | Better Auth の server.ts / client.ts |
| `src/lib/server/` | RPC ハンドラー、サーバー用コンテキスト、アバター |
| `src/lib/tmdb/` | client.ts, server.ts, mappers.ts (TMDbレスポンス → Content型変換) |
| `src/lib/watchlist/` | api.ts (CRUD, DI対応), mappers.ts, query-keys.ts |
| `src/context/` | AuthContext (signIn/signUp/signOut/resetPassword) |
| `src/hooks/` | use-watchlist, use-watchlist-mutations, use-tmdb-search, use-content-detail 等 |

## PWA (Serwist)

Service Worker: `src/app/sw.ts`

| リソース | キャッシュ戦略 |
|---------|--------------|
| TMDb画像 | CacheFirst (30日) |
| TMDb API | StaleWhileRevalidate (5分) |
| 認証ページ | NetworkFirst |
| メインページ / `/api/auth` / `/api/rpc` | NetworkOnly |

オフラインフォールバック: `/~offline`
