import { and, count, eq, inArray } from 'drizzle-orm';

import { follows, notifications, profiles } from '@/db/schema';
import { displayName, isUniqueConstraintError } from '@/lib/server/errors';

import type { AppDb } from '@/db/client';

type ProfileRow = typeof profiles.$inferSelect;

interface FollowerRow {
  profile: ProfileRow;
  isFollowing: boolean;
}

/**
 * フォロー関係のリポジトリ。
 * 旧 RLS: 参照はログインユーザー全員、追加・削除は follower_id が本人のときのみ。
 */
export function createFollowsRepository(db: AppDb, viewerId: string) {
  /** userId がフォローしている人 */
  async function listFollowing(userId: string): Promise<ProfileRow[]> {
    const rows = await db
      .select({ profile: profiles })
      .from(follows)
      .innerJoin(profiles, eq(profiles.id, follows.following_id))
      .where(eq(follows.follower_id, userId));
    return rows.map((r) => r.profile);
  }

  /** userId のフォロワー。isFollowing は閲覧者がその人をフォローしているか */
  async function listFollowers(userId: string): Promise<FollowerRow[]> {
    const rows = await db
      .select({ profile: profiles })
      .from(follows)
      .innerJoin(profiles, eq(profiles.id, follows.follower_id))
      .where(eq(follows.following_id, userId));
    if (rows.length === 0) return [];

    const followerIds = rows.map((r) => r.profile.id);
    const followed = await db
      .select({ id: follows.following_id })
      .from(follows)
      .where(
        and(
          eq(follows.follower_id, viewerId),
          inArray(follows.following_id, followerIds),
        ),
      );
    const followedSet = new Set(followed.map((r) => r.id));

    return rows.map((r) => ({
      profile: r.profile,
      isFollowing: followedSet.has(r.profile.id),
    }));
  }

  async function counts(
    userId: string,
  ): Promise<{ followingCount: number; followerCount: number }> {
    const [[following], [followers]] = await db.batch([
      db
        .select({ total: count() })
        .from(follows)
        .where(eq(follows.follower_id, userId)),
      db
        .select({ total: count() })
        .from(follows)
        .where(eq(follows.following_id, userId)),
    ]);
    return {
      followingCount: following?.total ?? 0,
      followerCount: followers?.total ?? 0,
    };
  }

  async function isFollowing(targetId: string): Promise<boolean> {
    const [row] = await db
      .select({ id: follows.following_id })
      .from(follows)
      .where(
        and(
          eq(follows.follower_id, viewerId),
          eq(follows.following_id, targetId),
        ),
      )
      .limit(1);
    return row !== undefined;
  }

  /** 既にフォロー済みなら何もしない。旧 notify_on_follow トリガー相当の通知も同時に作る */
  async function follow(targetId: string): Promise<void> {
    if (await isFollowing(targetId)) return;

    const [me] = await db
      .select({ name: profiles.name, handle: profiles.handle })
      .from(profiles)
      .where(eq(profiles.id, viewerId))
      .limit(1);

    try {
      await db.batch([
        db
          .insert(follows)
          .values({ follower_id: viewerId, following_id: targetId }),
        db.insert(notifications).values({
          user_id: targetId,
          type: 'follow',
          title: `${displayName(me)}さんがあなたをフォローしました`,
          target_id: viewerId,
        }),
      ]);
    } catch (error) {
      // 同時に二重フォローした場合は既にフォロー済みとして扱う
      if (isUniqueConstraintError(error)) return;
      throw error;
    }
  }

  async function unfollow(targetId: string): Promise<void> {
    await db
      .delete(follows)
      .where(
        and(
          eq(follows.follower_id, viewerId),
          eq(follows.following_id, targetId),
        ),
      );
  }

  return {
    listFollowing,
    listFollowers,
    counts,
    isFollowing,
    follow,
    unfollow,
  };
}

export type { FollowerRow };
