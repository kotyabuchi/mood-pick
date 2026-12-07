import { and, count, desc, eq } from 'drizzle-orm';

import { notifications } from '@/db/schema';

import type { AppDb } from '@/db/client';

type NotificationRow = typeof notifications.$inferSelect;

/**
 * 通知のリポジトリ。
 * 旧 RLS: 参照・既読化は本人のみ。作成はフォロー・おすすめ時にサーバーが行う。
 */
export function createNotificationsRepository(db: AppDb, viewerId: string) {
  const own = eq(notifications.user_id, viewerId);

  async function list(): Promise<NotificationRow[]> {
    return db
      .select()
      .from(notifications)
      .where(own)
      .orderBy(desc(notifications.created_at), desc(notifications.id))
      .limit(50);
  }

  async function unreadCount(): Promise<number> {
    const [row] = await db
      .select({ total: count() })
      .from(notifications)
      .where(and(own, eq(notifications.is_read, false)));
    return row?.total ?? 0;
  }

  async function markAsRead(id: string): Promise<void> {
    await db
      .update(notifications)
      .set({ is_read: true })
      .where(and(own, eq(notifications.id, id)));
  }

  async function markAllAsRead(): Promise<void> {
    await db
      .update(notifications)
      .set({ is_read: true })
      .where(and(own, eq(notifications.is_read, false)));
  }

  return { list, unreadCount, markAsRead, markAllAsRead };
}

export type { NotificationRow };
