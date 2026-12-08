import { getCloudflareContext } from '@opennextjs/cloudflare';

import { createDb } from '@/db/client';
import { createAuth } from '@/lib/auth/server';

import type { AppDb } from '@/db/client';
import type { Auth } from '@/lib/auth/server';

interface ServerContext {
  env: CloudflareEnv;
  db: AppDb;
  auth: Auth;
}

// 同じ isolate 内では D1 バインディングが同じなので、Better Auth の初期化を使い回す (CPU 時間対策)
let cached: { binding: unknown; context: ServerContext } | null = null;

async function getServerContext(): Promise<ServerContext> {
  const { env } = await getCloudflareContext({ async: true });
  if (cached?.binding === env.DB) return cached.context;

  const context: ServerContext = {
    env,
    db: createDb(env.DB),
    auth: createAuth({ ...process.env, ...env }),
  };
  cached = { binding: env.DB, context };
  return context;
}

/** ログイン中のユーザー ID。未ログインなら null */
async function getViewerId(headers: Headers): Promise<string | null> {
  const { auth } = await getServerContext();
  const session = await auth.api.getSession({ headers });
  return session?.user.id ?? null;
}

export { getServerContext, getViewerId };
export type { ServerContext };
