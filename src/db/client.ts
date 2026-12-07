import { drizzle } from 'drizzle-orm/d1';

import * as schema from './schema';

import type { D1Database } from '@cloudflare/workers-types';
import type { DrizzleD1Database } from 'drizzle-orm/d1';

type AppDb = DrizzleD1Database<typeof schema>;

/** D1 バインディングから Drizzle クライアントを作る */
function createDb(d1: D1Database): AppDb {
  return drizzle(d1, { schema });
}

export { createDb };
export type { AppDb };
