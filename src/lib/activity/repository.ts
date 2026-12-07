import { and, desc, eq, inArray, or } from 'drizzle-orm';

import { activityLog, follows, profiles } from '@/db/schema';

import type { AppDb } from '@/db/client';

type ActivityLogRow = typeof activityLog.$inferSelect;
type FeedProfile = Pick<
  typeof profiles.$inferSelect,
  'id' | 'name' | 'handle' | 'avatar_url'
>;

interface FeedRow {
  activity: ActivityLogRow;
  profile: FeedProfile | null;
}

/**
 * フィード (activity_log) のリポジトリ。
 * 旧 RLS: 本人 / フォロー中のユーザー / 自分宛てのおすすめ のみ閲覧可。
 * Supabase ではクエリに条件がなく RLS 任せだったので、ここで必ず絞る。
 */
export function createActivityRepository(db: AppDb, viewerId: string) {
  async function feed(): Promise<FeedRow[]> {
    const followedIds = db
      .select({ id: follows.following_id })
      .from(follows)
      .where(eq(follows.follower_id, viewerId));

    return db
      .select({
        activity: activityLog,
        profile: {
          id: profiles.id,
          name: profiles.name,
          handle: profiles.handle,
          avatar_url: profiles.avatar_url,
        },
      })
      .from(activityLog)
      .leftJoin(profiles, eq(profiles.id, activityLog.user_id))
      .where(
        or(
          eq(activityLog.user_id, viewerId),
          inArray(activityLog.user_id, followedIds),
          and(
            eq(activityLog.recipient_id, viewerId),
            eq(activityLog.action_type, 'recommend'),
          ),
        ),
      )
      .orderBy(desc(activityLog.created_at), desc(activityLog.id))
      .limit(50);
  }

  return { feed };
}

export type { ActivityLogRow, FeedProfile, FeedRow };
