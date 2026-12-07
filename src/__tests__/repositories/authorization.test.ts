// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { activityLog, notifications, watchlistItems } from '@/db/schema';
import { createActivityRepository } from '@/lib/activity/repository';
import { createFollowsRepository } from '@/lib/follows/repository';
import { createNotificationsRepository } from '@/lib/notifications/repository';
import { createProfileRepository } from '@/lib/profile/repository';
import { createRecommendationsRepository } from '@/lib/recommendations/repository';
import { ForbiddenError, ValidationError } from '@/lib/server/errors';
import { createWatchlistRepository } from '@/lib/watchlist/repository';
import { createTestD1, seedUser } from '@/test/d1';

import type { AppDb } from '@/db/client';

const movie = {
  tmdb_id: 27205,
  title: 'インセプション',
  type: 'movie' as const,
  poster_url: '/p.jpg',
  year: 2010,
  genre: 'SF',
  runtime: 148,
};

const recommendationContent = {
  tmdb_id: 27205,
  content_type: 'movie' as const,
  title: 'インセプション',
  poster_url: '/p.jpg',
  year: 2010,
  genre: 'SF',
  runtime: 148,
};

describe('リポジトリの認可 (旧 RLS 相当)', () => {
  let db: AppDb;
  let dispose: () => Promise<void>;

  beforeEach(async () => {
    ({ db, dispose } = await createTestD1());
    await seedUser(db, 'alice', { name: 'アリス' });
    await seedUser(db, 'bob', { name: 'ボブ' });
    await seedUser(db, 'carol', { name: 'キャロル' });
  });

  afterEach(async () => {
    await dispose();
  });

  describe('watchlist', () => {
    it('他人の見たいリストは見えず、更新・削除もできない', async () => {
      await createWatchlistRepository(db, 'alice').add(movie);
      const bob = createWatchlistRepository(db, 'bob');

      expect(await bob.list()).toEqual([]);
      expect(await bob.get(movie.tmdb_id)).toBeNull();
      expect(await bob.update(movie.tmdb_id, { status: 'watched' })).toBeNull();
      await bob.remove(movie.tmdb_id);

      const alice = createWatchlistRepository(db, 'alice');
      const item = await alice.get(movie.tmdb_id);
      expect(item?.status).toBe('want');
    });

    it('追加とステータス変更でフィード用の activity_log が作られる (dropped は除く)', async () => {
      const alice = createWatchlistRepository(db, 'alice');
      await alice.add(movie);
      await alice.update(movie.tmdb_id, { memo: 'メモだけ' });
      await alice.update(movie.tmdb_id, {
        status: 'watched',
        rating: 5,
        review: '最高',
      });
      await alice.update(movie.tmdb_id, { status: 'dropped' });

      const logs = await db.select().from(activityLog);
      expect(logs.map((l) => l.action_type)).toEqual(['want', 'watched']);
      expect(logs[1]?.rating).toBe(5);
      expect(logs[1]?.review).toBe('最高');
    });

    it('統計は本人の分だけを数える', async () => {
      await createWatchlistRepository(db, 'alice').add(movie);
      await createWatchlistRepository(db, 'bob').add({
        ...movie,
        status: 'watched',
      });

      expect(await createWatchlistRepository(db, 'alice').stats()).toEqual({
        want: 1,
        watching: 0,
        watched: 0,
        dropped: 0,
      });
    });

    it('watched_at 順は未視聴 (NULL) を末尾にし、期間別の視聴数を数える', async () => {
      const alice = createWatchlistRepository(db, 'alice');
      await alice.add({ ...movie, tmdb_id: 1, title: 'A' });
      await alice.add({
        ...movie,
        tmdb_id: 2,
        title: 'B',
        status: 'watched',
        watched_at: '2026-12-05T00:00:00.000Z',
      });
      await alice.add({
        ...movie,
        tmdb_id: 3,
        title: 'C',
        status: 'watched',
        watched_at: '2026-03-01T00:00:00.000Z',
      });

      const sorted = await alice.list(undefined, { sortBy: 'watched_at' });
      expect(sorted.map((r) => r.title)).toEqual(['B', 'C', 'A']);
      expect(
        await alice.timedStats(
          '2026-12-01T00:00:00.000Z',
          '2026-01-01T00:00:00.000Z',
        ),
      ).toEqual({ thisMonth: 1, thisYear: 2 });
    });

    it('INSERT の user_id はサーバー側で本人に固定される', async () => {
      await createWatchlistRepository(db, 'alice').add(movie);
      const [row] = await db.select().from(watchlistItems);
      expect(row?.user_id).toBe('alice');
    });
  });

  describe('activity feed', () => {
    it('本人・フォロー中・自分宛てのおすすめだけが見える', async () => {
      await createWatchlistRepository(db, 'bob').add(movie);
      await createWatchlistRepository(db, 'carol').add({
        ...movie,
        tmdb_id: 1,
      });

      // フォロー前: bob の履歴は見えない
      expect(await createActivityRepository(db, 'alice').feed()).toEqual([]);

      await createFollowsRepository(db, 'alice').follow('bob');
      const feed = await createActivityRepository(db, 'alice').feed();
      expect(feed.map((f) => f.activity.user_id)).toEqual(['bob']);
      expect(feed[0]?.profile?.name).toBe('ボブ');

      // carol → bob へのおすすめは alice には見えない
      await createFollowsRepository(db, 'carol').follow('bob');
      await createRecommendationsRepository(db, 'carol').send({
        toUserIds: ['bob'],
        content: recommendationContent,
      });
      const after = await createActivityRepository(db, 'alice').feed();
      expect(after.some((f) => f.activity.action_type === 'recommend')).toBe(
        false,
      );

      // bob には自分宛てのおすすめが見える
      const bobFeed = await createActivityRepository(db, 'bob').feed();
      expect(
        bobFeed.some(
          (f) =>
            f.activity.action_type === 'recommend' &&
            f.activity.user_id === 'carol',
        ),
      ).toBe(true);
    });
  });

  describe('follows', () => {
    it('フォローすると相手に通知が届き、二重フォローは無視される', async () => {
      const alice = createFollowsRepository(db, 'alice');
      await alice.follow('bob');
      await alice.follow('bob');

      expect(await alice.isFollowing('bob')).toBe(true);
      expect(await alice.counts('alice')).toEqual({
        followingCount: 1,
        followerCount: 0,
      });

      const bobNotifications = await createNotificationsRepository(
        db,
        'bob',
      ).list();
      expect(bobNotifications).toHaveLength(1);
      expect(bobNotifications[0]?.title).toBe(
        'アリスさんがあなたをフォローしました',
      );
    });

    it('アンフォローは自分のフォロー関係だけを消す', async () => {
      await createFollowsRepository(db, 'alice').follow('carol');
      await createFollowsRepository(db, 'bob').follow('carol');

      await createFollowsRepository(db, 'alice').unfollow('carol');
      const followers = await createFollowsRepository(
        db,
        'alice',
      ).listFollowers('carol');
      expect(followers.map((f) => f.profile.id)).toEqual(['bob']);
    });
  });

  describe('notifications', () => {
    it('他人の通知は見えず、既読にもできない', async () => {
      await createFollowsRepository(db, 'alice').follow('bob');
      const [notification] = await db.select().from(notifications);
      if (!notification) throw new Error('notification not created');

      const carol = createNotificationsRepository(db, 'carol');
      expect(await carol.list()).toEqual([]);
      await carol.markAsRead(notification.id);
      await carol.markAllAsRead();

      expect(await createNotificationsRepository(db, 'bob').unreadCount()).toBe(
        1,
      );
    });
  });

  describe('recommendations', () => {
    it('フォローしていない相手にはおすすめできない', async () => {
      await expect(
        createRecommendationsRepository(db, 'alice').send({
          toUserIds: ['bob'],
          content: recommendationContent,
        }),
      ).rejects.toBeInstanceOf(ForbiddenError);
    });

    it('おすすめすると相手に通知が届く', async () => {
      await createFollowsRepository(db, 'alice').follow('bob');
      await createRecommendationsRepository(db, 'alice').send({
        toUserIds: ['bob'],
        content: recommendationContent,
        message: 'ぜひ',
      });
      const list = await createNotificationsRepository(db, 'bob').list();
      expect(list.map((n) => n.title)).toContain(
        'アリスさんがあなたにインセプションをおすすめしました',
      );
    });
  });

  describe('profiles', () => {
    it('更新は本人のプロフィールだけに反映される', async () => {
      const updated = await createProfileRepository(db, 'alice').updateOwn({
        name: '新しい名前',
      });
      expect(updated.id).toBe('alice');
      expect((await createProfileRepository(db, 'bob').get('bob'))?.name).toBe(
        'ボブ',
      );
    });

    it('handle は正規化・形式チェックされ、重複を判定できる', async () => {
      const alice = createProfileRepository(db, 'alice');
      const updated = await alice.updateOwn({ handle: ' Alice_01 ' });
      expect(updated.handle).toBe('alice_01');

      await expect(alice.updateOwn({ handle: 'ab' })).rejects.toBeInstanceOf(
        ValidationError,
      );
      expect(
        await createProfileRepository(db, 'bob').isHandleAvailable('ALICE_01'),
      ).toBe(false);
      expect(await alice.isHandleAvailable('alice_01')).toBe(true);
    });
  });
});
