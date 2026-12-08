'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useRpc } from './use-rpc';

import { useAuth } from '@/context/auth-context';
import { createFollowsApi } from '@/lib/follows';
import { profileKeys } from '@/lib/profile';

export function useOwnProfile() {
  const { user } = useAuth();
  const rpc = useRpc();
  const api = useMemo(() => createFollowsApi(rpc), [rpc]);

  return useQuery({
    queryKey: profileKeys.own(user?.id ?? ''),
    queryFn: () => api.fetchUserProfile(user?.id ?? ''),
    enabled: !!user,
  });
}
