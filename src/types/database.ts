// DB 行の型。Drizzle スキーマ (src/db/schema.ts) を Single Source of Truth として導出する。
import type {
  activityLog,
  notifications,
  profiles,
  watchlistItems,
} from '@/db/schema';

type ActivityLogRow = typeof activityLog.$inferSelect;
type NotificationRow = typeof notifications.$inferSelect;
type ProfileRow = typeof profiles.$inferSelect;
type WatchlistItemRow = typeof watchlistItems.$inferSelect;

export type { ActivityLogRow, NotificationRow, ProfileRow, WatchlistItemRow };
