// @vitest-environment node
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { profiles, user } from '@/db/schema';
import { createAuth } from '@/lib/auth/server';
import { createTestD1 } from '@/test/d1';

import type { D1Database } from '@cloudflare/workers-types';
import type { AppDb } from '@/db/client';

let db: AppDb;
let d1: D1Database;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ db, d1, dispose } = await createTestD1());
});

afterEach(async () => {
  await dispose();
});

function authFor(allowed: string) {
  return createAuth({
    DB: d1,
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret',
    BETTER_AUTH_URL: 'http://localhost:3000',
    GOOGLE_CLIENT_ID: 'id',
    GOOGLE_CLIENT_SECRET: 'secret',
    ALLOWED_EMAILS: allowed,
  });
}

describe('createAuth のユーザー作成フック', () => {
  it('許可されたメールならユーザーと profiles 行が作られる', async () => {
    const ctx = await authFor('me@example.com').$context;
    const created = await ctx.internalAdapter.createUser(
      {
        email: 'me@example.com',
        name: 'Me',
        emailVerified: true,
      },
      { method: 'oauth' },
    );

    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, created.id));
    expect(profile).toMatchObject({ name: 'Me', handle: null });
  });

  it('許可されていないメールは作成できない', async () => {
    const ctx = await authFor('me@example.com').$context;
    const created = await ctx.internalAdapter.createUser(
      {
        email: 'stranger@example.com',
        name: 'Stranger',
        emailVerified: true,
      },
      { method: 'oauth' },
    );
    expect(created).toBeNull();
    expect(await db.select().from(user)).toHaveLength(0);
  });
});
