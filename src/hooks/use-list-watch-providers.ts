import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';

import { getWatchProviders } from '@/lib/tmdb/client';
import { getFlatrateProviders } from '@/lib/tmdb/watch-providers';

import type { UseQueryResult } from '@tanstack/react-query';
import type { WatchlistItem, WatchProviderSummary } from '@/types';

const EMPTY: WatchProviderSummary[] = [];

/** 参照を安定させるためモジュールレベルに置く (useQueries の combine) */
function combineResults(results: UseQueryResult<WatchProviderSummary[]>[]) {
  return {
    providerLists: results.map((result) => result.data ?? EMPTY),
    isLoading: results.some((result) => result.isPending),
  };
}

function toTmdbType(type: WatchlistItem['type']): 'movie' | 'tv' {
  return type === 'anime' ? 'tv' : type;
}

/**
 * リストの各作品の見放題配信サービス (日本) を取得する。
 * Query Key は作品詳細の「今すぐ見る」シート (useWatchProviders) と共通。
 */
export function useListWatchProviders(items: WatchlistItem[]) {
  const { providerLists, isLoading } = useQueries({
    queries: items.map((item) => {
      const type = toTmdbType(item.type);
      return {
        queryKey: ['tmdb', 'watch-providers', type, item.tmdbId],
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          getWatchProviders(item.tmdbId, type, signal),
        staleTime: 60 * 60 * 1000,
        select: getFlatrateProviders,
      };
    }),
    combine: combineResults,
  });

  const providersByItem = useMemo(() => {
    const map = new Map<string, WatchProviderSummary[]>();
    items.forEach((item, index) => {
      map.set(item.watchlistId, providerLists[index] ?? EMPTY);
    });
    return map;
  }, [items, providerLists]);

  return { providersByItem, isLoading };
}
