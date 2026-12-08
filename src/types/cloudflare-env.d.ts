import type { D1Database, R2Bucket } from '@cloudflare/workers-types';

// wrangler.jsonc のバインディングと対応させる。
// `wrangler types` の生成物は Workers ランタイム型が DOM 型と衝突するため使わず、必要な型だけ import する。
declare global {
  interface CloudflareEnv {
    DB: D1Database;
    AVATARS: R2Bucket;
    // Secrets (wrangler secret put / GitHub Actions から登録)
    BETTER_AUTH_SECRET?: string;
    BETTER_AUTH_URL?: string;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    ALLOWED_EMAILS?: string;
  }
}
