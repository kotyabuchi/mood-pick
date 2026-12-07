import { and, eq, inArray } from 'drizzle-orm';

import {
  activityLog,
  follows,
  notifications,
  profiles,
  recommendations,
} from '@/db/schema';
import { displayName, ForbiddenError } from '@/lib/server/errors';

import type { AppDb } from '@/db/client';

type RecommendationContent = Pick<
  typeof recommendations.$inferInsert,
  | 'tmdb_id'
  | 'content_type'
  | 'title'
  | 'poster_url'
  | 'year'
  | 'genre'
  | 'runtime'
>;

interface SendParams {
  toUserIds: string[];
  content: RecommendationContent;
  message?: string | null;
}

/**
 * おすすめ送信のリポジトリ。
 * 旧 RLS: 送信者が本人で、相手をフォローしている場合のみ作成可。
 * 旧 on_recommendation_created トリガー相当の activity_log / notifications も同じ batch で作る。
 */
export function createRecommendationsRepository(db: AppDb, viewerId: string) {
  async function send({ toUserIds, content, message }: SendParams) {
    const recipients = [...new Set(toUserIds)];
    if (recipients.length === 0) return;

    const followed = await db
      .select({ id: follows.following_id })
      .from(follows)
      .where(
        and(
          eq(follows.follower_id, viewerId),
          inArray(follows.following_id, recipients),
        ),
      );
    const followedSet = new Set(followed.map((r) => r.id));
    if (recipients.some((id) => !followedSet.has(id))) {
      throw new ForbiddenError(
        'フォローしていないユーザーにはおすすめできません',
      );
    }

    const [me] = await db
      .select({ name: profiles.name, handle: profiles.handle })
      .from(profiles)
      .where(eq(profiles.id, viewerId))
      .limit(1);
    const sender = displayName(me);

    const statements = recipients.flatMap((toUserId) => [
      db.insert(recommendations).values({
        ...content,
        from_user_id: viewerId,
        to_user_id: toUserId,
        message: message || null,
      }),
      db.insert(activityLog).values({
        user_id: viewerId,
        tmdb_id: content.tmdb_id,
        action_type: 'recommend',
        message: message || null,
        recipient_id: toUserId,
        title: content.title,
        poster_url: content.poster_url,
        content_type: content.content_type,
        genre: content.genre ?? '',
        runtime: content.runtime ?? 0,
        year: content.year ?? 0,
      }),
      db.insert(notifications).values({
        user_id: toUserId,
        type: 'recommendation',
        title: `${sender}さんがあなたに${content.title}をおすすめしました`,
        target_id: `${content.tmdb_id}?type=${content.content_type}`,
      }),
    ]);

    const [first, ...rest] = statements;
    if (!first) return;
    await db.batch([first, ...rest]);
  }

  return { send };
}

export type { RecommendationContent, SendParams };
