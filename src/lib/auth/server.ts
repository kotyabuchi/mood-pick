import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';

import { isAllowedEmail } from './allowed-emails';

import { createDb } from '@/db/client';
import * as schema from '@/db/schema';

import type { D1Database } from '@cloudflare/workers-types';

interface AuthEnv {
  DB: D1Database;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  ALLOWED_EMAILS?: string;
}

/**
 * Better Auth (Google ログインのみ)。
 * - ALLOWED_EMAILS に無いメールアドレスはユーザー作成の時点で拒否する
 * - ユーザー作成直後に profiles 行を作る (旧 handle_new_user トリガー相当)
 */
function createAuth(env: AuthEnv) {
  const db = createDb(env.DB);

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, { provider: 'sqlite', schema }),
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID ?? '',
        clientSecret: env.GOOGLE_CLIENT_SECRET ?? '',
        prompt: 'select_account',
      },
    },
    session: {
      // セッション確認のたびに D1 を引かないよう 5 分間 Cookie にキャッシュする (CPU 時間対策)
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (!isAllowedEmail(user.email, env.ALLOWED_EMAILS)) {
              // throw すると OAuth コールバックで生の JSON が表示されるため、false を返して
              // errorCallbackURL (/login?error=unable_to_create_user) へリダイレクトさせる
              console.warn(
                `[auth] sign-up rejected (ALLOWED_EMAILS ${env.ALLOWED_EMAILS ? 'is set' : 'is NOT set'})`,
              );
              return false;
            }
            return { data: user };
          },
          after: async (user) => {
            await db
              .insert(schema.profiles)
              .values({ id: user.id, name: user.name ?? '' })
              .onConflictDoNothing();
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;

export { createAuth };
export type { Auth, AuthEnv };
