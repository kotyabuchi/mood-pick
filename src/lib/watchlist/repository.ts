import { and, asc, count, desc, eq, gte, sql } from 'drizzle-orm';

import { activityLog, watchlistItems } from '@/db/schema';

import type { AppDb } from '@/db/client';
import type { WatchlistSortOption, WatchStatus } from '@/types';

type WatchlistItemRow = typeof watchlistItems.$inferSelect;
type NewWatchlistItem = Omit<
  typeof watchlistItems.$inferInsert,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>;
type WatchlistItemChanges = Partial<NewWatchlistItem>;

interface ListOptions {
  sortBy?: WatchlistSortOption;
  limit?: number;
  offset?: number;
}

interface WatchlistStats {
  want: number;
  watching: number;
  watched: number;
  dropped: number;
}

/** 旧 log_watchlist_activity トリガー相当: フィードに出す activity_log 行 */
function toActivity(userId: string, row: NewWatchlistItem) {
  const status = row.status ?? 'want';
  if (status === 'dropped') return null;
  return {
    user_id: userId,
    tmdb_id: row.tmdb_id,
    action_type: status,
    rating: status === 'watched' ? (row.rating ?? null) : null,
    review: status === 'watched' ? (row.review ?? null) : null,
    title: row.title,
    poster_url: row.poster_url ?? '',
    content_type: row.type,
    genre: row.genre ?? '',
    runtime: row.runtime ?? 0,
    year: row.year ?? 0,
  } satisfies typeof activityLog.$inferInsert;
}

/**
 * 見たいリスト (watchlist_items) のリポジトリ。
 * 旧 RLS「本人のみ CRUD」: すべてのクエリを viewerId で絞る。
 */
export function createWatchlistRepository(db: AppDb, viewerId: string) {
  const own = eq(watchlistItems.user_id, viewerId);

  async function list(
    status?: WatchStatus,
    options: ListOptions = {},
  ): Promise<WatchlistItemRow[]> {
    const sortBy = options.sortBy ?? 'created_at';
    const orderBy =
      sortBy === 'title'
        ? asc(watchlistItems.title)
        : sortBy === 'watched_at'
          ? // Postgres の nullsFirst: false と同じく NULL を末尾に
            sql`${watchlistItems.watched_at} desc nulls last`
          : desc(watchlistItems[sortBy]);

    const query = db
      .select()
      .from(watchlistItems)
      .where(status ? and(own, eq(watchlistItems.status, status)) : own)
      .orderBy(orderBy);

    if (options.limit) {
      return query.limit(options.limit).offset(options.offset ?? 0);
    }
    return query;
  }

  async function get(tmdbId: number): Promise<WatchlistItemRow | null> {
    const [row] = await db
      .select()
      .from(watchlistItems)
      .where(and(own, eq(watchlistItems.tmdb_id, tmdbId)))
      .limit(1);
    return row ?? null;
  }

  async function add(item: NewWatchlistItem): Promise<WatchlistItemRow> {
    const insert = db
      .insert(watchlistItems)
      .values({ ...item, user_id: viewerId })
      .returning();
    const activity = toActivity(viewerId, item);

    if (!activity) {
      const [row] = await insert;
      if (!row) throw new Error('Failed to insert watchlist item');
      return row;
    }
    const [[row]] = await db.batch([
      insert,
      db.insert(activityLog).values(activity),
    ]);
    if (!row) throw new Error('Failed to insert watchlist item');
    return row;
  }

  /** 該当アイテムがなければ null */
  async function update(
    tmdbId: number,
    changes: WatchlistItemChanges,
  ): Promise<WatchlistItemRow | null> {
    const current = await get(tmdbId);
    if (!current) return null;

    const update = db
      .update(watchlistItems)
      .set(changes)
      .where(and(own, eq(watchlistItems.tmdb_id, tmdbId)))
      .returning();

    // 旧トリガー: ステータスが変わったときだけ記録
    const statusChanged =
      changes.status !== undefined && changes.status !== current.status;
    const activity = statusChanged
      ? toActivity(viewerId, { ...current, ...changes })
      : null;

    if (!activity) {
      const [row] = await update;
      return row ?? null;
    }
    const [[row]] = await db.batch([
      update,
      db.insert(activityLog).values(activity),
    ]);
    return row ?? null;
  }

  async function remove(tmdbId: number): Promise<void> {
    await db
      .delete(watchlistItems)
      .where(and(own, eq(watchlistItems.tmdb_id, tmdbId)));
  }

  async function stats(): Promise<WatchlistStats> {
    const rows = await db
      .select({ status: watchlistItems.status, total: count() })
      .from(watchlistItems)
      .where(own)
      .groupBy(watchlistItems.status);

    const result: WatchlistStats = {
      want: 0,
      watching: 0,
      watched: 0,
      dropped: 0,
    };
    for (const row of rows) result[row.status] = row.total;
    return result;
  }

  /** 期間の起点はクライアントのタイムゾーンで計算した ISO 文字列を受け取る */
  async function timedStats(
    startOfMonth: string,
    startOfYear: string,
  ): Promise<{ thisMonth: number; thisYear: number }> {
    const watchedSince = (since: string) =>
      db
        .select({ total: count() })
        .from(watchlistItems)
        .where(
          and(
            own,
            eq(watchlistItems.status, 'watched'),
            gte(watchlistItems.watched_at, since),
          ),
        );

    const [[month], [year]] = await db.batch([
      watchedSince(startOfMonth),
      watchedSince(startOfYear),
    ]);
    return { thisMonth: month?.total ?? 0, thisYear: year?.total ?? 0 };
  }

  return { list, get, add, update, remove, stats, timedStats };
}

export type { NewWatchlistItem, WatchlistItemChanges, WatchlistItemRow };
