import { mapProfileRowToListUser } from './mappers';

import type { RpcCall } from '@/lib/rpc/client';
import type { User } from '@/types';
import type { ProfileRow } from '@/types/database';

/**
 * DI パターン: RPC 関数を注入して Follows API を生成。
 * follower_id はサーバー側でログインユーザーに固定されるため、
 * followerId 引数は互換のために残しているだけで送信しない。
 */
export function createFollowsApi(call: RpcCall) {
  async function fetchFollowing(userId: string): Promise<User[]> {
    const rows = await call('follows.listFollowing', userId);
    return rows.map((profile) => mapProfileRowToListUser(profile, true));
  }

  async function fetchFollowers(
    userId: string,
    _viewerId?: string,
  ): Promise<User[]> {
    const rows = await call('follows.listFollowers', userId);
    return rows.map(({ profile, isFollowing }) => ({
      ...mapProfileRowToListUser(profile),
      isFollowing,
    }));
  }

  async function fetchFollowCounts(
    userId: string,
  ): Promise<{ followingCount: number; followerCount: number }> {
    return call('follows.counts', userId);
  }

  async function checkIsFollowing(
    _followerId: string,
    followingId: string,
  ): Promise<boolean> {
    return call('follows.isFollowing', followingId);
  }

  async function follow(_followerId: string, followingId: string) {
    await call('follows.follow', followingId);
  }

  async function unfollow(_followerId: string, followingId: string) {
    await call('follows.unfollow', followingId);
  }

  async function fetchUserProfile(userId: string): Promise<ProfileRow | null> {
    return call('profile.get', userId);
  }

  return {
    fetchFollowing,
    fetchFollowers,
    fetchFollowCounts,
    checkIsFollowing,
    follow,
    unfollow,
    fetchUserProfile,
  };
}
