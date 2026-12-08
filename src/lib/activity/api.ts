import { mapActivityRowToFeedItem } from './mappers';

import type { RpcCall } from '@/lib/rpc/client';
import type { FeedItem } from '@/types';

/**
 * DI パターン: RPC 関数を注入して Activity API を生成
 */
export function createActivityApi(call: RpcCall) {
  async function fetchFeed(): Promise<FeedItem[]> {
    const rows = await call('activity.feed');
    return rows.map(({ activity, profile }) =>
      mapActivityRowToFeedItem(activity, profile),
    );
  }

  return {
    fetchFeed,
  };
}
