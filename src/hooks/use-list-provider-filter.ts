import { useCallback, useMemo } from 'react';

import { useListWatchProviders } from './use-list-watch-providers';
import { useProviderFilter } from './use-provider-filter';

import {
  buildProviderOptions,
  filterByProviders,
} from '@/lib/tmdb/watch-providers';

import type { WatchlistItem } from '@/types';

const NO_ITEMS: WatchlistItem[] = [];

/**
 * マイリストの配信サイト絞り込み (見たい / 視聴中のみ)。
 * 表示中タブの作品の配信情報を取得し、選択肢と絞り込み後の作品を返す。
 */
export function useListProviderFilter(
  activeTab: string,
  wantItems: WatchlistItem[],
  watchingItems: WatchlistItem[],
) {
  const isFilterable = activeTab === 'want' || activeTab === 'watching';
  const targetItems = activeTab === 'watching' ? watchingItems : wantItems;
  const { providersByItem, isLoading } = useListWatchProviders(
    isFilterable ? targetItems : NO_ITEMS,
  );
  const { selectedIds, toggle, clear } = useProviderFilter();

  const getProviders = useCallback(
    (item: WatchlistItem) => providersByItem.get(item.watchlistId) ?? [],
    [providersByItem],
  );
  const options = useMemo(
    () => buildProviderOptions([...providersByItem.values()]),
    [providersByItem],
  );
  // 保存済みでも今のリストに無いサービスは選択していない扱いにする
  const activeIds = useMemo(() => {
    const available = new Set(options.map((option) => option.id));
    return selectedIds.filter((id) => available.has(id));
  }, [selectedIds, options]);
  const activeNames = useMemo(() => {
    const active = new Set(activeIds);
    return options
      .filter((option) => active.has(option.id))
      .map((option) => option.name);
  }, [options, activeIds]);

  const filteredWant = useMemo(
    () => filterByProviders(wantItems, getProviders, activeIds),
    [wantItems, getProviders, activeIds],
  );
  const filteredWatching = useMemo(
    () => filterByProviders(watchingItems, getProviders, activeIds),
    [watchingItems, getProviders, activeIds],
  );

  return {
    isFilterable,
    options,
    activeIds,
    activeNames,
    filteredWant,
    filteredWatching,
    getProviders,
    /** 保存済みの選択があり、配信情報を読み込み中 (一覧のちらつき防止) */
    isWaiting: isLoading && selectedIds.length > 0,
    toggle,
    clear,
  };
}
