'use client';

import { useQuery } from '@tanstack/react-query';

import { getTrendingMovies } from '@/lib/tmdb/client';

/** 今週話題の映画 Top10。週単位のランキングなので 1 時間キャッシュする */
export function useTrendingMovies() {
  return useQuery({
    queryKey: ['tmdb', 'trending', 'movie', 'week'],
    queryFn: ({ signal }) => getTrendingMovies(signal),
    staleTime: 60 * 60 * 1000,
  });
}
