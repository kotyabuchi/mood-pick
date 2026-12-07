'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useRpc } from './use-rpc';

import { useAuth } from '@/context/auth-context';
import { createWatchlistApi, watchlistKeys } from '@/lib/watchlist';

import type { WatchlistSortOption, WatchStatus } from '@/types';

export function useWatchlist(
  status?: WatchStatus,
  options?: { sortBy?: WatchlistSortOption },
) {
  const { user } = useAuth();
  const rpc = useRpc();
  const api = useMemo(() => createWatchlistApi(rpc), [rpc]);
  const sortBy = options?.sortBy;

  return useQuery({
    queryKey: watchlistKeys.list(status, sortBy),
    queryFn: () => api.fetchWatchlist(status, { sortBy }),
    enabled: !!user,
  });
}

export function useWatchlistItem(tmdbId: number | null) {
  const { user } = useAuth();
  const rpc = useRpc();
  const api = useMemo(() => createWatchlistApi(rpc), [rpc]);

  return useQuery({
    queryKey: watchlistKeys.detail(tmdbId ?? 0),
    queryFn: () => api.fetchWatchlistItem(tmdbId ?? 0),
    enabled: !!user && tmdbId !== null,
  });
}

export function useWatchlistStats() {
  const { user } = useAuth();
  const rpc = useRpc();
  const api = useMemo(() => createWatchlistApi(rpc), [rpc]);

  return useQuery({
    queryKey: watchlistKeys.stats(),
    queryFn: () => api.fetchWatchlistStats(),
    enabled: !!user,
  });
}
