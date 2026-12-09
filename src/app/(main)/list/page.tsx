'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  ArrowsDownUpIcon,
  BookmarkSimpleIcon,
  CheckCircleIcon,
  PlayIcon,
} from '@phosphor-icons/react/ssr';
import { m } from 'motion/react';

import { HeaderActions } from '@/components/layout/header-actions';
import { ContentCard } from '@/components/ui/content-card';
import { EmptyState } from '@/components/ui/empty-state';
import { FadeInItem } from '@/components/ui/fade-in-item';
import { ProviderFilter } from '@/components/ui/provider-filter';
import { SectionDivider } from '@/components/ui/section-divider';
import { FORCE_SKELETON, ListPageSkeleton } from '@/components/ui/skeletons';
import { TabBarSegment } from '@/components/ui/tab-bar-segment';
import { useListProviderFilter } from '@/hooks/use-list-provider-filter';
import { useWatchlist, useWatchlistStats } from '@/hooks/use-watchlist';
import { daysUntil } from '@/lib/utils';

import type { ReactNode } from 'react';
import type { WatchlistSortOption } from '@/types';

const TABS = [
  { id: 'want', label: '見たい' },
  { id: 'watching', label: '視聴中' },
  { id: 'watched', label: '見た' },
] as const;

const SORT_LABELS: Record<WatchlistSortOption, string> = {
  created_at: '追加日',
  title: 'タイトル',
  watched_at: '視聴日',
};

function getDefaultSort(tab: string): WatchlistSortOption {
  return tab === 'watched' ? 'watched_at' : 'created_at';
}

function ProviderLoadingCards() {
  return (
    <output
      className="block space-y-2.5 animate-pulse lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-x-4 lg:gap-y-3.5 lg:space-y-0"
      aria-label="配信情報を読み込み中"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <div
          key={`provider-loading-${i.toString()}`}
          className="h-[98px] rounded-sm bg-surface-light"
        />
      ))}
    </output>
  );
}

function ProviderEmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="rounded-sm border border-dashed border-border px-3 py-10 text-center lg:col-span-2">
      <p className="mb-1.5 font-serif text-[17px] font-extrabold text-text-primary">
        選んだ配信サイトで見られる作品はありません
      </p>
      <p className="mb-4 text-xs text-text-secondary">
        別のサイトを選ぶか、絞り込みを解除してください
      </p>
      <button
        type="button"
        onClick={onClear}
        className="text-[13px] font-bold text-gold hover:text-gold-light"
      >
        絞り込みを解除
      </button>
    </div>
  );
}

interface ProviderFilteredBodyProps {
  isWaiting: boolean;
  isEmpty: boolean;
  onClear: () => void;
  children: ReactNode;
}

/** 絞り込み中の読み込み・0件の表示を切り替える */
function ProviderFilteredBody({
  isWaiting,
  isEmpty,
  onClear,
  children,
}: ProviderFilteredBodyProps) {
  if (isWaiting) return <ProviderLoadingCards />;
  if (isEmpty) return <ProviderEmptyState onClear={onClear} />;
  return <>{children}</>;
}

export default function ListPage() {
  const [activeTab, setActiveTab] = useState('want');
  const [sortBy, setSortBy] = useState<WatchlistSortOption>(() =>
    getDefaultSort('want'),
  );

  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab);
    setSortBy(getDefaultSort(tab));
  }, []);

  const wantSortBy = activeTab === 'want' ? sortBy : getDefaultSort('want');
  const watchingSortBy =
    activeTab === 'watching' ? sortBy : getDefaultSort('watching');
  const watchedSortBy =
    activeTab === 'watched' ? sortBy : getDefaultSort('watched');

  const { data: stats } = useWatchlistStats();
  const { data: wantItems = [], isLoading: wantLoading } = useWatchlist(
    'want',
    { sortBy: wantSortBy },
  );
  const { data: watchingItems = [], isLoading: watchingLoading } = useWatchlist(
    'watching',
    { sortBy: watchingSortBy },
  );
  const { data: watchedItems = [], isLoading: watchedLoading } = useWatchlist(
    'watched',
    { sortBy: watchedSortBy },
  );

  const isLoading = wantLoading || watchingLoading || watchedLoading;

  const providerFilter = useListProviderFilter(
    activeTab,
    wantItems,
    watchingItems,
  );
  const {
    filteredWant,
    filteredWatching,
    getProviders,
    isWaiting: waitingForProviders,
    clear,
  } = providerFilter;

  const tabs = useMemo(
    () =>
      TABS.map((tab) => ({
        ...tab,
        count:
          tab.id === 'want'
            ? (stats?.want ?? 0)
            : tab.id === 'watching'
              ? (stats?.watching ?? 0)
              : (stats?.watched ?? 0),
      })),
    [stats],
  );

  const sortOptions = useMemo(() => {
    const options: WatchlistSortOption[] = ['created_at', 'title'];
    if (activeTab === 'watched') {
      options.push('watched_at');
    }
    return options;
  }, [activeTab]);

  const urgentItems = useMemo(
    () =>
      filteredWant.filter((i) =>
        i.streaming.some(
          (s) =>
            s.expiresAt &&
            daysUntil(s.expiresAt) <= 7 &&
            daysUntil(s.expiresAt) >= 0,
        ),
      ),
    [filteredWant],
  );

  const normalWantItems = useMemo(
    () => filteredWant.filter((i) => !urgentItems.includes(i)),
    [filteredWant, urgentItems],
  );

  if (FORCE_SKELETON || isLoading) {
    return (
      <div className="max-w-4xl mx-auto lg:max-w-6xl">
        <div className="px-5 pt-5 pb-4 lg:px-0 lg:pt-6">
          <h1 className="font-serif font-extrabold text-[28px] text-text-primary">
            マイリスト
          </h1>
        </div>
        <ListPageSkeleton />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto lg:max-w-6xl">
      <div className="flex items-end justify-between px-5 pt-5 pb-4 lg:px-0 lg:pt-6">
        <div>
          <p className="mb-1 font-mono text-[11px] tracking-[0.2em] text-gold">
            MY PROGRAM
          </p>
          <h1 className="font-serif font-extrabold text-[28px] text-text-primary">
            マイリスト
          </h1>
        </div>
        <HeaderActions />
      </div>

      {/* PC ではタブと並び順を1行に並べる */}
      <div className="lg:mb-5 lg:flex lg:items-center lg:justify-between lg:gap-6">
        <div className="px-5 mb-4 lg:mb-0 lg:w-[420px] lg:px-0">
          <TabBarSegment
            tabs={tabs}
            activeId={activeTab}
            onTabChange={handleTabChange}
          />
        </div>

        <div className="flex items-center justify-end gap-2 px-5 mb-3 lg:mb-0 lg:px-0">
          <ArrowsDownUpIcon className="size-4 text-text-secondary" />
          <label
            htmlFor="sort-select"
            className="text-[13px] text-text-secondary"
          >
            並び順
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as WatchlistSortOption)}
            className="h-9 bg-surface text-text-primary text-[13px] rounded-[3px] border border-border px-2 focus:outline-none focus:ring-1 focus:ring-gold"
          >
            {sortOptions.map((option) => (
              <option key={option} value={option}>
                {SORT_LABELS[option]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {providerFilter.isFilterable && providerFilter.options.length > 0 && (
        <ProviderFilter
          options={providerFilter.options}
          selectedIds={providerFilter.activeIds}
          activeNames={providerFilter.activeNames}
          matchCount={
            (activeTab === 'watching' ? filteredWatching : filteredWant).length
          }
          onToggle={providerFilter.toggle}
          onClear={clear}
        />
      )}

      <m.div
        key={activeTab}
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.28, ease: [0.3, 0.7, 0.2, 1] }}
        className="px-5 space-y-2.5 pb-8 lg:grid lg:grid-cols-2 lg:gap-x-4 lg:gap-y-3.5 lg:space-y-0 lg:px-0"
      >
        {activeTab === 'want' &&
          (wantItems.length === 0 ? (
            <div className="lg:col-span-2">
              <EmptyState
                icon={BookmarkSimpleIcon}
                title="見たい作品がまだありません"
                description="気になる作品を追加しましょう"
                action={{ label: '作品を探す', href: '/search' }}
              />
            </div>
          ) : (
            <ProviderFilteredBody
              isWaiting={waitingForProviders}
              isEmpty={filteredWant.length === 0}
              onClear={clear}
            >
              {urgentItems.length > 0 && (
                <>
                  <div className="lg:col-span-2">
                    <SectionDivider label="まもなく終了" />
                  </div>
                  {urgentItems.map((item, index) => (
                    <FadeInItem key={item.watchlistId} index={index}>
                      <ContentCard
                        item={item}
                        variant="horizontal"
                        showExpiration
                        providers={getProviders(item)}
                      />
                    </FadeInItem>
                  ))}
                  <div className="lg:col-span-2">
                    <SectionDivider />
                  </div>
                </>
              )}
              {normalWantItems.map((item, index) => (
                <FadeInItem key={item.watchlistId} index={index}>
                  <ContentCard
                    item={item}
                    variant="horizontal"
                    showExpiration
                    providers={getProviders(item)}
                  />
                </FadeInItem>
              ))}
            </ProviderFilteredBody>
          ))}

        {activeTab === 'watching' &&
          (watchingItems.length === 0 ? (
            <div className="lg:col-span-2">
              <EmptyState
                icon={PlayIcon}
                title="視聴中の作品はありません"
                description="見始めた作品をここで管理できます"
                action={{ label: '作品を探す', href: '/search' }}
              />
            </div>
          ) : (
            <ProviderFilteredBody
              isWaiting={waitingForProviders}
              isEmpty={filteredWatching.length === 0}
              onClear={clear}
            >
              {filteredWatching.map((item, index) => (
                <FadeInItem key={item.watchlistId} index={index}>
                  <ContentCard
                    item={item}
                    variant="horizontal"
                    showMemo
                    providers={getProviders(item)}
                  />
                </FadeInItem>
              ))}
            </ProviderFilteredBody>
          ))}

        {activeTab === 'watched' &&
          (watchedItems.length === 0 ? (
            <div className="lg:col-span-2">
              <EmptyState
                icon={CheckCircleIcon}
                title="見た作品はまだありません"
                description="見終わった作品を記録しましょう"
                action={{ label: '作品を探す', href: '/search' }}
              />
            </div>
          ) : (
            watchedItems.map((item, index) => (
              <FadeInItem key={item.watchlistId} index={index}>
                <ContentCard item={item} variant="horizontal" showRating />
              </FadeInItem>
            ))
          ))}
      </m.div>
    </div>
  );
}
