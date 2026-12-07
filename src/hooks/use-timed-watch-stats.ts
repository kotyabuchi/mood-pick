'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useRpc } from './use-rpc';

import { useAuth } from '@/context/auth-context';
import { createWatchlistApi, watchlistKeys } from '@/lib/watchlist';

export function useTimedWatchStats() {
  const { user } = useAuth();
  const rpc = useRpc();
  const api = useMemo(() => createWatchlistApi(rpc), [rpc]);

  return useQuery({
    queryKey: watchlistKeys.timedStats(),
    queryFn: () => api.fetchTimedWatchStats(),
    enabled: !!user,
  });
}
