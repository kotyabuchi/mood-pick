import { Miniflare } from 'miniflare';

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createDb } from '@/db/client';
import { profiles, user } from '@/db/schema';

import type { D1Database } from '@cloudflare/workers-types';
import type { AppDb } from '@/db/client';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../drizzle/migrations');

interface TestD1 {
  db: AppDb;
  d1: D1Database;
  dispose: () => Promise<void>;
}

/**
 * Miniflare のローカル D1 (本番と同じ SQLite エンジン) にマイグレーションを適用した DB を作る。
 * テストごとに独立したインメモリ DB になる。
 */
async function createTestD1(): Promise<TestD1> {
  const mf = new Miniflare({
    modules: true,
    script: 'export default { fetch: () => new Response(null) }',
    d1Databases: ['DB'],
  });
  const d1 = await mf.getD1Database('DB');

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    const statements = readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean);
    await d1.batch(statements.map((s) => d1.prepare(s)));
  }

  return {
    db: createDb(d1 as unknown as D1Database),
    d1: d1 as unknown as D1Database,
    dispose: () => mf.dispose(),
  };
}

/** Better Auth の user と profiles をまとめて作る */
async function seedUser(
  db: AppDb,
  id: string,
  overrides: { name?: string; handle?: string | null } = {},
): Promise<void> {
  await db.insert(user).values({
    id,
    name: overrides.name ?? id,
    email: `${id}@example.com`,
    updatedAt: new Date(),
  });
  await db.insert(profiles).values({
    id,
    name: overrides.name ?? id,
    handle: overrides.handle ?? null,
  });
}

export { createTestD1, seedUser };
