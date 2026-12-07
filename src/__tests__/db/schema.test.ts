// @vitest-environment node
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { follows, profiles, watchlistItems } from '@/db/schema';
import { createTestD1, seedUser } from '@/test/d1';

import type { AppDb } from '@/db/client';

describe('D1 schema', () => {
  let db: AppDb;
  let dispose: () => Promise<void>;

  beforeEach(async () => {
    ({ db, dispose } = await createTestD1());
    await seedUser(db, 'alice');
    await seedUser(db, 'bob');
  });

  afterEach(async () => {
    await dispose();
  });

  it('mood_tags を JSON 配列として往復できる', async () => {
    await db.insert(watchlistItems).values({
      user_id: 'alice',
      tmdb_id: 1,
      title: 'A',
      type: 'movie',
      mood_tags: ['興奮', '笑い'],
    });
    const [row] = await db.select().from(watchlistItems);
    expect(row?.mood_tags).toEqual(['興奮', '笑い']);
    expect(row?.status).toBe('want');
  });

  it('CHECK 制約: 不正な rating を拒否する', async () => {
    await expect(
      db.insert(watchlistItems).values({
        user_id: 'alice',
        tmdb_id: 1,
        title: 'A',
        type: 'movie',
        rating: 6,
      }),
    ).rejects.toThrow();
  });

  it('CHECK 制約: 自分自身はフォローできない', async () => {
    await expect(
      db
        .insert(follows)
        .values({ follower_id: 'alice', following_id: 'alice' }),
    ).rejects.toThrow();
  });

  it('UNIQUE: 同じユーザー・同じ TMDb ID は重複できない', async () => {
    const values = {
      user_id: 'alice',
      tmdb_id: 1,
      title: 'A',
      type: 'movie' as const,
    };
    await db.insert(watchlistItems).values(values);
    await expect(db.insert(watchlistItems).values(values)).rejects.toThrow();
  });

  it('外部キー: profiles 削除で watchlist_items もカスケード削除される', async () => {
    await db.insert(watchlistItems).values({
      user_id: 'bob',
      tmdb_id: 1,
      title: 'A',
      type: 'movie',
    });
    await db.delete(profiles).where(eq(profiles.id, 'bob'));
    const rows = await db.select().from(watchlistItems);
    expect(rows).toHaveLength(0);
  });
});
