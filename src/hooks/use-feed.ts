'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useRpc } from './use-rpc';

import { useAuth } from '@/context/auth-context';
import { createActivityApi, feedKeys } from '@/lib/activity';

export function useFeed() {
  const { user } = useAuth();
  const rpc = useRpc();
  const api = useMemo(() => createActivityApi(rpc), [rpc]);

  return useQuery({
    queryKey: feedKeys.list(),
    queryFn: () => api.fetchFeed(),
    enabled: !!user,
  });
}
