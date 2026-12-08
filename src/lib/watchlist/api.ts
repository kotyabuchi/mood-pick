import { mapRowToWatchlistItem } from './mappers';

import type { RpcCall } from '@/lib/rpc/client';
import type {
  NewWatchlistItem,
  WatchlistItemChanges,
} from '@/lib/watchlist/repository';
import type { WatchlistItem, WatchlistSortOption, WatchStatus } from '@/types';

/**
 * DI パターン: RPC 関数を注入して Watchlist API を生成。
 * user_id はサーバー側でログインユーザーに固定される。
 */
export function createWatchlistApi(call: RpcCall) {
  async function fetchWatchlist(
    status?: WatchStatus,
    options?: {
      sortBy?: WatchlistSortOption;
      limit?: number;
      offset?: number;
    },
  ): Promise<WatchlistItem[]> {
    const rows = await call('watchlist.list', status, options);
    return rows.map(mapRowToWatchlistItem);
  }

  async function fetchWatchlistItem(
    tmdbId: number,
  ): Promise<WatchlistItem | null> {
    const row = await call('watchlist.get', tmdbId);
    return row ? mapRowToWatchlistItem(row) : null;
  }

  async function addWatchlistItem(
    item: NewWatchlistItem,
  ): Promise<WatchlistItem> {
    const row = await call('watchlist.add', item);
    return mapRowToWatchlistItem(row);
  }

  async function updateWatchlistItem(
    tmdbId: number,
    updates: WatchlistItemChanges,
  ): Promise<WatchlistItem> {
    const row = await call('watchlist.update', tmdbId, updates);
    if (!row) throw new Error('見たいリストに見つかりませんでした');
    return mapRowToWatchlistItem(row);
  }

  async function removeWatchlistItem(tmdbId: number): Promise<void> {
    await call('watchlist.remove', tmdbId);
  }

  async function fetchWatchlistStats(): Promise<{
    want: number;
    watching: number;
    watched: number;
    dropped: number;
  }> {
    return call('watchlist.stats');
  }

  async function fetchTimedWatchStats(): Promise<{
    thisMonth: number;
    thisYear: number;
  }> {
    // 「今月」「今年」はブラウザのタイムゾーンで区切る
    const now = new Date();
    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    ).toISOString();
    const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString();
    return call('watchlist.timedStats', startOfMonth, startOfYear);
  }

  return {
    fetchWatchlist,
    fetchWatchlistItem,
    addWatchlistItem,
    updateWatchlistItem,
    removeWatchlistItem,
    fetchWatchlistStats,
    fetchTimedWatchStats,
  };
}
