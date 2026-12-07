// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createActivityApi } from '@/lib/activity/api';
import { createFollowsApi } from '@/lib/follows/api';
import { createNotificationsApi } from '@/lib/notifications/api';
import { createProfileApi } from '@/lib/profile/api';
import { createRecommendationsApi } from '@/lib/recommendations/api';
import { handleRpc } from '@/lib/server/rpc';
import { createWatchlistApi } from '@/lib/watchlist/api';
import { mapContentToInsertRow } from '@/lib/watchlist/mappers';
import { createTestD1, seedUser } from '@/test/d1';

import type { AppDb } from '@/db/client';
import type { RpcCall } from '@/lib/rpc/client';
import type { ContentDetail } from '@/types';

/**
 * クライアントの API 層 → JSON → /api/rpc ハンドラー → リポジトリ → D1 → mapper
 * の一連を、fetch だけ省いて通しで確かめる。
 */
function rpcAs(db: AppDb, viewerId: string): RpcCall {
  return (async (method: string, ...args: unknown[]) => {
    const body: unknown = JSON.parse(JSON.stringify({ method, args }));
    const res = await handleRpc(db, viewerId, body);
    const json = (await res.json()) as { data?: unknown; error?: string };
    if (!res.ok) throw new Error(json.error);
    return json.data;
  }) as RpcCall;
}

const content: ContentDetail = {
  id: 'movie-100',
  tmdbId: 100,
  title: 'テスト映画',
  type: 'movie',
  posterUrl: 'https://image.tmdb.org/p.jpg',
  year: 2024,
  synopsis: 'あらすじ',
  moodTags: ['excited'],
  attentionLevel: 'focused',
  streaming: [],
  genre: 'アクション',
  runtime: 120,
};

let db: AppDb;
let dispose: () => Promise<void>;

beforeEach(async () => {
  ({ db, dispose } = await createTestD1());
  await seedUser(db, 'alice', { name: 'Alice', handle: 'alice' });
  await seedUser(db, 'bob', { name: 'Bob', handle: 'bob' });
});

afterEach(async () => {
  await dispose();
});

describe('watchlist api', () => {
  it('追加・取得・更新・削除・集計が通しで動く', async () => {
    const api = createWatchlistApi(rpcAs(db, 'alice'));

    const added = await api.addWatchlistItem(mapContentToInsertRow(content));
    expect(added).toMatchObject({
      tmdbId: 100,
      title: 'テスト映画',
      status: 'want',
      moodTags: ['excited'],
    });

    // status / options を省略しても (JSON で null になっても) 動く
    expect(await api.fetchWatchlist()).toHaveLength(1);
    expect(await api.fetchWatchlist('watched')).toHaveLength(0);

    const watchedAt = new Date().toISOString();
    const updated = await api.updateWatchlistItem(100, {
      status: 'watched',
      watched_at: watchedAt,
      rating: 4,
    });
    expect(updated).toMatchObject({ status: 'watched', rating: 4 });

    expect(await api.fetchWatchlistStats()).toEqual({
      want: 0,
      watching: 0,
      watched: 1,
      dropped: 0,
    });
    expect(await api.fetchTimedWatchStats()).toEqual({
      thisMonth: 1,
      thisYear: 1,
    });

    await api.removeWatchlistItem(100);
    expect(await api.fetchWatchlistItem(100)).toBeNull();
  });

  it('存在しない作品の更新はエラーになる', async () => {
    const api = createWatchlistApi(rpcAs(db, 'alice'));
    await expect(
      api.updateWatchlistItem(999, { status: 'watched' }),
    ).rejects.toThrow();
  });

  it('他人のリストは見えない', async () => {
    await createWatchlistApi(rpcAs(db, 'alice')).addWatchlistItem(
      mapContentToInsertRow(content),
    );
    expect(await createWatchlistApi(rpcAs(db, 'bob')).fetchWatchlist()).toEqual(
      [],
    );
  });
});

describe('follows / profile / recommendations / notifications / activity api', () => {
  it('フォロー → おすすめ → 通知 → フィードが通しで動く', async () => {
    const aliceFollows = createFollowsApi(rpcAs(db, 'alice'));
    await aliceFollows.follow('alice', 'bob');

    expect(await aliceFollows.checkIsFollowing('alice', 'bob')).toBe(true);
    expect(await aliceFollows.fetchFollowCounts('alice')).toEqual({
      followingCount: 1,
      followerCount: 0,
    });
    const following = await aliceFollows.fetchFollowing('alice');
    expect(following.map((u) => u.id)).toEqual(['bob']);
    expect(following[0]?.isFollowing).toBe(true);

    const bobFollowers = await createFollowsApi(
      rpcAs(db, 'bob'),
    ).fetchFollowers('bob', 'bob');
    expect(bobFollowers).toMatchObject([{ id: 'alice', isFollowing: false }]);

    await createRecommendationsApi(rpcAs(db, 'alice')).sendRecommendations(
      'alice',
      { toUserIds: ['bob'], content, contentType: 'movie', message: '' },
    );

    const bobNotifications = createNotificationsApi(rpcAs(db, 'bob'));
    expect(await bobNotifications.fetchUnreadCount()).toBe(2);
    const list = await bobNotifications.fetchNotifications();
    expect(list.map((n) => n.type).sort()).toEqual([
      'follow',
      'recommendation',
    ]);

    const first = list[0];
    if (!first) throw new Error('notification missing');
    await bobNotifications.markAsRead(first.id);
    expect(await bobNotifications.fetchUnreadCount()).toBe(1);
    await bobNotifications.markAllAsRead();
    expect(await bobNotifications.fetchUnreadCount()).toBe(0);

    const feed = await createActivityApi(rpcAs(db, 'bob')).fetchFeed();
    expect(feed).toMatchObject([
      { actionType: 'recommend', user: { id: 'alice', name: 'Alice' } },
    ]);
  });

  it('フォローしていない相手へのおすすめは拒否される', async () => {
    await expect(
      createRecommendationsApi(rpcAs(db, 'alice')).sendRecommendations(
        'alice',
        { toUserIds: ['bob'], content, contentType: 'movie' },
      ),
    ).rejects.toThrow();
  });

  it('プロフィールの更新とハンドル確認', async () => {
    const profile = createProfileApi(rpcAs(db, 'alice'));
    expect(await profile.checkHandleAvailable('bob', 'alice')).toBe(false);
    expect(await profile.checkHandleAvailable('newname', 'alice')).toBe(true);

    const updated = await profile.updateProfile('alice', {
      name: 'アリス',
      handle: 'NewName',
    });
    expect(updated).toMatchObject({ name: 'アリス', handle: 'newname' });

    // userId 引数に他人を渡しても自分のプロフィールしか変わらない
    await profile.updateProfile('bob', { name: '乗っ取り' });
    const bob = await createFollowsApi(rpcAs(db, 'bob')).fetchUserProfile(
      'bob',
    );
    expect(bob?.name).toBe('Bob');
  });
});

describe('handleRpc', () => {
  it('未ログインは 401', async () => {
    const res = await handleRpc(db, null, { method: 'watchlist.list' });
    expect(res.status).toBe(401);
  });

  it('存在しないメソッドは 404 (プロトタイプのプロパティも不可)', async () => {
    for (const method of ['watchlist.drop', 'constructor', 'toString']) {
      const res = await handleRpc(db, 'alice', { method, args: [] });
      expect(res.status).toBe(404);
    }
  });

  it('不正なボディや引数は 400', async () => {
    expect((await handleRpc(db, 'alice', null)).status).toBe(400);
    expect(
      (await handleRpc(db, 'alice', { method: 'watchlist.list', args: 'x' }))
        .status,
    ).toBe(400);
  });

  it('不正なハンドルは 400、権限のない操作は 403', async () => {
    const invalid = await handleRpc(db, 'alice', {
      method: 'profile.updateOwn',
      args: [{ handle: 'a!' }],
    });
    expect(invalid.status).toBe(400);

    const forbidden = await handleRpc(db, 'alice', {
      method: 'recommendations.send',
      args: [
        {
          toUserIds: ['bob'],
          content: {
            tmdb_id: 1,
            content_type: 'movie',
            title: 't',
            poster_url: '',
            year: 2024,
            genre: '',
            runtime: 0,
          },
        },
      ],
    });
    expect(forbidden.status).toBe(403);
  });
});
