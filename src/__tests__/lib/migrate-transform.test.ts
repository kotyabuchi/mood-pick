// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  buildMigrationSql,
  sqlValue,
  toIso,
} from '../../../scripts/migrate/transform.mjs';

import { createTestD1, seedUser } from '@/test/d1';

import type { D1Database } from '@cloudflare/workers-types';
import type { AppDb } from '@/db/client';

const watchRow = {
  id: '11111111-1111-1111-1111-111111111111',
  user_id: 'old-uid',
  tmdb_id: 100,
  title: "It's a test",
  type: 'movie',
  poster_url: 'https://image.tmdb.org/p.jpg',
  year: 2024,
  genre: 'アクション',
  runtime: 120,
  synopsis: 'あらすじ',
  mood_tags: ['excited', 'laugh'],
  attention_level: 'focused',
  status: 'watched',
  memo: null,
  rating: 4,
  review: 'よかった',
  watched_at: '2026-03-01T12:00:00.123456+00:00',
  dropped_at: null,
  created_at: '2026-02-01T00:00:00+00:00',
  updated_at: '2026-03-01T12:00:00+00:00',
};

const activityRow = {
  id: '22222222-2222-2222-2222-222222222222',
  user_id: 'old-uid',
  tmdb_id: 100,
  action_type: 'watched',
  rating: 4,
  review: 'よかった',
  message: null,
  recipient_id: null,
  title: "It's a test",
  poster_url: '',
  content_type: 'movie',
  genre: 'アクション',
  runtime: 120,
  year: 2024,
  created_at: '2026-03-01T12:00:00+00:00',
};

describe('sqlValue / toIso', () => {
  it('文字列のクォートをエスケープし、null や真偽値を変換する', () => {
    expect(sqlValue("it's")).toBe("'it''s'");
    expect(sqlValue(null)).toBe('NULL');
    expect(sqlValue(true)).toBe('1');
    expect(sqlValue(3)).toBe('3');
  });

  it('Postgres のタイムスタンプを ISO (Z) に揃える', () => {
    expect(toIso('2026-03-01T21:00:00+09:00')).toBe('2026-03-01T12:00:00.000Z');
    expect(toIso(null)).toBeNull();
  });
});

describe('buildMigrationSql を D1 に流す', () => {
  let db: AppDb;
  let d1: D1Database;
  let dispose: () => Promise<void>;

  beforeEach(async () => {
    ({ db, d1, dispose } = await createTestD1());
    await seedUser(db, 'new-uid', { name: 'Me', handle: 'me' });
  });

  afterEach(async () => {
    await dispose();
  });

  async function run(sql: string) {
    const statements = sql.split('\n').filter(Boolean);
    await d1.batch(statements.map((s) => d1.prepare(s)));
  }

  it('新しいユーザー ID に付け替えて入る。2 回流しても重複しない', async () => {
    const sql = buildMigrationSql(
      {
        watchlist: [watchRow],
        activity: [
          activityRow,
          { ...activityRow, id: 'x', recipient_id: 'someone' },
        ],
      },
      'new-uid',
    );
    await run(sql);
    await run(sql);

    const items = await db.query.watchlistItems.findMany();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      user_id: 'new-uid',
      title: "It's a test",
      mood_tags: ['excited', 'laugh'],
      watched_at: '2026-03-01T12:00:00.123Z',
    });

    const activity = await db.query.activityLog.findMany();
    expect(activity).toHaveLength(1);
    expect(activity[0]?.user_id).toBe('new-uid');
  });

  it('同じ作品が既に D1 にあれば既存を残す', async () => {
    await run(
      buildMigrationSql(
        {
          watchlist: [{ ...watchRow, id: 'existing', status: 'want' }],
          activity: [],
        },
        'new-uid',
      ),
    );
    await run(
      buildMigrationSql({ watchlist: [watchRow], activity: [] }, 'new-uid'),
    );

    const items = await db.query.watchlistItems.findMany();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe('existing');
  });
});
