'use client';

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { MagnifyingGlassIcon, XCircleIcon } from '@phosphor-icons/react/ssr';
import { m } from 'motion/react';
import { useRouter, useSearchParams } from 'next/navigation';

import { TrendingTop10 } from '@/components/search/trending-top10';
import { AddToWatchlistDialog } from '@/components/ui/add-to-watchlist-dialog';
import { AttentionChip } from '@/components/ui/attention-chip';
import { ContentCard } from '@/components/ui/content-card';
import { DurationChip } from '@/components/ui/duration-chip';
import { EmptyState } from '@/components/ui/empty-state';
import { FadeInItem } from '@/components/ui/fade-in-item';
import { MoodChip } from '@/components/ui/mood-chip';
import { ContentCardSkeleton, FORCE_SKELETON } from '@/components/ui/skeletons';
import { AttentionLevels, Durations, Moods } from '@/constants/theme';
import { useDebounce } from '@/hooks/use-debounce';
import { useTmdbSearch } from '@/hooks/use-tmdb-search';
import { useTrendingMovies } from '@/hooks/use-trending-movies';
import { useWatchlist } from '@/hooks/use-watchlist';
import { cn } from '@/lib/cn';

import type {
  AttentionLevelId,
  Content,
  ContentType,
  DurationId,
  MoodId,
} from '@/types';

/** アニメは TMDb 上は tv なので、検索結果と見たいリストの照合では同一視する */
function contentKey(tmdbId: number, type: ContentType) {
  return `${type === 'anime' ? 'tv' : type}:${tmdbId}`;
}

function SearchContent() {
  const router = useRouter();

  const searchParams = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMoods, setSelectedMoods] = useState<MoodId[]>([]);
  const [selectedDuration, setSelectedDuration] = useState<DurationId | null>(
    null,
  );
  const [selectedAttention, setSelectedAttention] =
    useState<AttentionLevelId | null>(null);

  const [addDialogContent, setAddDialogContent] = useState<Content | null>(
    null,
  );

  // クイック操作「見たいに追加」から来たときはタイトル検索に入力を合わせる
  const focusTitle = searchParams.get('focus') === 'title';
  useEffect(() => {
    if (focusTitle) searchInputRef.current?.focus();
  }, [focusTitle]);

  const debouncedQuery = useDebounce(searchQuery, 300);
  const isTextMode = searchQuery.length > 0;
  const { results, isLoading, error } = useTmdbSearch(debouncedQuery);
  const trending = useTrendingMovies();
  const { data: watchlist } = useWatchlist();
  const addedKeys = useMemo(
    () =>
      new Set(
        (watchlist ?? []).map((item) => contentKey(item.tmdbId, item.type)),
      ),
    [watchlist],
  );

  const handleMoodToggle = useCallback((moodId: MoodId) => {
    setSelectedMoods((prev) =>
      prev.includes(moodId)
        ? prev.filter((m) => m !== moodId)
        : [...prev, moodId],
    );
  }, []);

  const handleDurationToggle = useCallback((durationId: DurationId) => {
    setSelectedDuration((prev) => (prev === durationId ? null : durationId));
  }, []);

  const handleAttentionToggle = useCallback((attentionId: AttentionLevelId) => {
    setSelectedAttention((prev) => (prev === attentionId ? null : attentionId));
  }, []);

  const hasAnyFilter =
    selectedMoods.length > 0 || !!selectedDuration || !!selectedAttention;

  const handleSearch = useCallback(() => {
    if (!hasAnyFilter) return;
    const params = new URLSearchParams();
    if (selectedMoods.length > 0) params.set('moods', selectedMoods.join(','));
    if (selectedDuration) params.set('duration', selectedDuration);
    if (selectedAttention) params.set('attention', selectedAttention);
    router.push(`/results?${params.toString()}`);
  }, [
    hasAnyFilter,
    selectedMoods,
    selectedDuration,
    selectedAttention,
    router,
  ]);

  return (
    <div className="max-w-4xl mx-auto relative min-h-screen lg:max-w-6xl">
      {/* 検索入力 */}
      <div className="px-5 pt-5 pb-2 lg:px-0 lg:pt-6 lg:max-w-2xl">
        <div className="flex items-center h-12 rounded-sm border border-border bg-surface px-3 focus-within:border-gold transition-colors">
          <MagnifyingGlassIcon
            size={20}
            className="text-text-disabled shrink-0"
          />
          <input
            ref={searchInputRef}
            type="text"
            aria-label="タイトルで探す"
            className="flex-1 ml-2 bg-transparent text-sm text-text-primary placeholder:text-text-disabled outline-none"
            placeholder="タイトルで探す..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-text-disabled hover:text-text-secondary"
            >
              <XCircleIcon size={20} />
            </button>
          )}
        </div>
      </div>

      {isTextMode ? (
        <div className="px-4 space-y-1 pb-8 lg:grid lg:grid-cols-2 lg:gap-x-8 lg:space-y-0 lg:px-0 lg:pt-4">
          {(FORCE_SKELETON || isLoading) && ( // TEMP: skeleton debug
            <div
              className="space-y-1 animate-pulse lg:col-span-2"
              data-testid="skeleton"
            >
              <ContentCardSkeleton />
              <ContentCardSkeleton />
              <ContentCardSkeleton />
            </div>
          )}
          {error && (
            <p className="text-center text-sm text-error py-12 lg:col-span-2">
              検索中にエラーが発生しました
            </p>
          )}
          {!isLoading &&
            !error &&
            results.length === 0 &&
            debouncedQuery.length >= 2 && (
              <div className="lg:col-span-2">
                <EmptyState
                  icon={MagnifyingGlassIcon}
                  title={`「${debouncedQuery}」に一致する作品が見つかりません`}
                  description="別のキーワードで検索してみてください"
                />
              </div>
            )}
          {results.map((item) => (
            <ContentCard
              key={item.id}
              item={item}
              variant="list-item"
              showAddButton
              isAdded={addedKeys.has(contentKey(item.tmdbId, item.type))}
              onAddPress={() => setAddDialogContent(item)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-6 px-5 pt-4 pb-6 lg:grid lg:grid-cols-3 lg:gap-x-10 lg:gap-y-8 lg:px-0 lg:pt-8">
          <div className="lg:col-span-3">
            <p className="mb-1 font-mono text-[11px] tracking-[0.2em] text-gold">
              TONIGHT&apos;S PROGRAM
            </p>
            <m.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="font-serif font-extrabold text-[28px] text-text-primary"
            >
              どんな気分？
            </m.h1>
          </div>

          <FadeInItem index={1}>
            <h2 className="mb-3 text-[13px] font-bold text-text-primary">
              <span className="font-mono text-gold">01 </span>気分
              <span className="font-normal text-text-secondary">
                {' '}
                · いくつでも
              </span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {Moods.map((mood) => (
                <MoodChip
                  key={mood.id}
                  mood={{ id: mood.id, label: mood.label }}
                  selected={selectedMoods.includes(mood.id as MoodId)}
                  onPress={() => handleMoodToggle(mood.id as MoodId)}
                />
              ))}
            </div>
          </FadeInItem>

          <FadeInItem index={2}>
            <h2 className="mb-3 text-[13px] font-bold text-text-primary">
              <span className="font-mono text-gold">02 </span>使える時間
            </h2>
            <div className="flex flex-wrap gap-2">
              {Durations.map((d) => (
                <DurationChip
                  key={d.id}
                  item={{ id: d.id, label: d.label }}
                  selected={selectedDuration === d.id}
                  onPress={() => handleDurationToggle(d.id as DurationId)}
                />
              ))}
            </div>
          </FadeInItem>

          <FadeInItem index={3}>
            <h2 className="mb-3 text-[13px] font-bold text-text-primary">
              <span className="font-mono text-gold">03 </span>集中度
            </h2>
            <div className="flex flex-wrap gap-2">
              {AttentionLevels.map((a) => (
                <AttentionChip
                  key={a.id}
                  item={{ id: a.id, label: a.label }}
                  selected={selectedAttention === a.id}
                  onPress={() =>
                    handleAttentionToggle(a.id as AttentionLevelId)
                  }
                />
              ))}
            </div>
          </FadeInItem>
        </div>
      )}

      {/* 検索ボタン（気分モード時のみ） */}
      {!isTextMode && (
        <div className="px-5 pb-4 lg:flex lg:justify-end lg:border-t lg:border-dashed lg:border-border lg:px-0 lg:pt-6">
          <m.button
            type="button"
            onClick={handleSearch}
            disabled={!hasAnyFilter}
            whileTap={hasAnyFilter ? { scale: 0.98 } : undefined}
            className={cn(
              'w-full h-14 rounded-sm text-base font-bold tracking-wider transition-colors lg:w-[360px]',
              hasAnyFilter
                ? 'bg-accent text-on-accent hover:bg-accent-hover'
                : 'bg-surface-light text-text-disabled cursor-not-allowed',
            )}
          >
            見たいリストから探す
          </m.button>
        </div>
      )}

      {!isTextMode && (
        <TrendingTop10
          items={trending.data}
          isLoading={trending.isLoading}
          isError={trending.isError}
          isAdded={(item) => addedKeys.has(contentKey(item.tmdbId, item.type))}
          onAddPress={setAddDialogContent}
        />
      )}

      <AddToWatchlistDialog
        open={!!addDialogContent}
        onOpenChange={(open) => !open && setAddDialogContent(null)}
        content={addDialogContent}
      />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchContent />
    </Suspense>
  );
}
