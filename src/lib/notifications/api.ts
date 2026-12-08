import { mapNotificationRowToNotification } from './mappers';

import type { RpcCall } from '@/lib/rpc/client';
import type { Notification } from '@/types';

export function createNotificationsApi(call: RpcCall) {
  async function fetchNotifications(): Promise<Notification[]> {
    const rows = await call('notifications.list');
    return rows.map(mapNotificationRowToNotification);
  }

  async function fetchUnreadCount(): Promise<number> {
    return call('notifications.unreadCount');
  }

  async function markAsRead(id: string): Promise<void> {
    await call('notifications.markAsRead', id);
  }

  async function markAllAsRead(): Promise<void> {
    await call('notifications.markAllAsRead');
  }

  return { fetchNotifications, fetchUnreadCount, markAsRead, markAllAsRead };
}
