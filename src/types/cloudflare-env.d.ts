import type { D1Database, R2Bucket } from '@cloudflare/workers-types';

// wrangler.jsonc のバインディングと対応させる。
// `wrangler types` の生成物は Workers ランタイム型が DOM 型と衝突するため使わず、必要な型だけ import する。
declare global {
  interface CloudflareEnv {
    DB: D1Database;
    AVATARS: R2Bucket;
  }
}
