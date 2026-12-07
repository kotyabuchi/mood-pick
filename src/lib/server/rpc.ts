import { ForbiddenError, ValidationError } from './errors';

import { createActivityRepository } from '@/lib/activity/repository';
import { createFollowsRepository } from '@/lib/follows/repository';
import { createNotificationsRepository } from '@/lib/notifications/repository';
import { createProfileRepository } from '@/lib/profile/repository';
import { createRecommendationsRepository } from '@/lib/recommendations/repository';
import { createWatchlistRepository } from '@/lib/watchlist/repository';

import type { AppDb } from '@/db/client';

/**
 * クライアントから /api/rpc 経由で呼べるメソッドの一覧。
 * すべてのリポジトリはログイン中のユーザー (viewerId) で絞られている (旧 RLS 相当)。
 * ここに無い操作はクライアントから実行できない。
 */
function createRpcHandlers(db: AppDb, viewerId: string) {
  const watchlist = createWatchlistRepository(db, viewerId);
  const follows = createFollowsRepository(db, viewerId);
  const profile = createProfileRepository(db, viewerId);
  const notifications = createNotificationsRepository(db, viewerId);
  const activity = createActivityRepository(db, viewerId);
  const recommendations = createRecommendationsRepository(db, viewerId);

  return {
    'watchlist.list': watchlist.list,
    'watchlist.get': watchlist.get,
    'watchlist.add': watchlist.add,
    'watchlist.update': watchlist.update,
    'watchlist.remove': watchlist.remove,
    'watchlist.stats': watchlist.stats,
    'watchlist.timedStats': watchlist.timedStats,
    'follows.listFollowing': follows.listFollowing,
    'follows.listFollowers': follows.listFollowers,
    'follows.counts': follows.counts,
    'follows.isFollowing': follows.isFollowing,
    'follows.follow': follows.follow,
    'follows.unfollow': follows.unfollow,
    'profile.get': profile.get,
    'profile.updateOwn': profile.updateOwn,
    'profile.isHandleAvailable': profile.isHandleAvailable,
    'notifications.list': notifications.list,
    'notifications.unreadCount': notifications.unreadCount,
    'notifications.markAsRead': notifications.markAsRead,
    'notifications.markAllAsRead': notifications.markAllAsRead,
    'activity.feed': activity.feed,
    'recommendations.send': recommendations.send,
  };
}

type RpcHandlers = ReturnType<typeof createRpcHandlers>;
type RpcMethod = keyof RpcHandlers;

function isRpcMethod(
  handlers: RpcHandlers,
  method: unknown,
): method is RpcMethod {
  return typeof method === 'string' && Object.hasOwn(handlers, method);
}

/** JSON では undefined が null になるので、引数の null は undefined に戻す */
function normalizeArgs(args: unknown): unknown[] | null {
  if (!Array.isArray(args)) return null;
  return args.map((a) => (a === null ? undefined : a));
}

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

/** /api/rpc の本体。route.ts から呼ぶ (テストからも直接呼べるよう切り出している) */
async function handleRpc(
  db: AppDb,
  viewerId: string | null,
  body: unknown,
): Promise<Response> {
  if (!viewerId) return errorResponse(401, 'Unauthorized');
  if (typeof body !== 'object' || body === null) {
    return errorResponse(400, 'Invalid body');
  }

  const handlers = createRpcHandlers(db, viewerId);
  const { method, args } = body as { method?: unknown; args?: unknown };
  if (!isRpcMethod(handlers, method)) {
    return errorResponse(404, 'Unknown method');
  }
  const normalized = normalizeArgs(args ?? []);
  if (!normalized) return errorResponse(400, 'Invalid args');

  try {
    const fn = handlers[method] as (...a: unknown[]) => Promise<unknown>;
    const result = await fn(...normalized);
    return Response.json({ data: result ?? null });
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return errorResponse(403, error.message);
    }
    if (error instanceof ValidationError) {
      return errorResponse(400, error.message);
    }
    console.error(`[rpc] ${method} failed`, error);
    return errorResponse(500, 'Internal Server Error');
  }
}

export { createRpcHandlers, handleRpc, isRpcMethod, normalizeArgs };
export type { RpcHandlers, RpcMethod };
