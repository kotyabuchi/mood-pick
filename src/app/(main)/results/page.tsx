'use client';

import { Suspense, useMemo, useRef, useState } from 'react';
import { CaretLeftIcon, MagnifyingGlassIcon } from '@phosphor-icons/react/ssr';
import { m } from 'motion/react';
import { useRouter, useSearchParams } from 'next/navigation';

import { AdmitTicket } from '@/components/ticket/admit-ticket';
import { ContentCard } from '@/components/ui/content-card';
import { EmptyState } from '@/components/ui/empty-state';
import { ContentCardSkeleton, FORCE_SKELETON } from '@/components/ui/skeletons';
import { WatchProvidersSheet } from '@/components/ui/watch-providers-sheet';
import { AttentionLevels, Durations, Moods } from '@/constants/theme';
import { useWatchlist } from '@/hooks/use-watchlist';
import { formatCount } from '@/lib/ticket';

import type { AttentionLevelId, DurationId, MoodId } from '@/types';

function ResultsContentSkeleton() {
  return (
    <div
      className="px-4 pb-8 lg:px-0 space-y-2 animate-pulse"
      data-testid="skeleton"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <ContentCardSkeleton key={`result-${i.toString()}`} />
      ))}
    </div>
  );
}

function ResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const moods = searchParams.get('moods');
  const duration = searchParams.get('duration');
  const attention = searchParams.get('attention');
  const pickRandom = searchParams.get('pick') === 'random';

  const { data: wantItems = [], isLoading } = useWatchlist('want');
  const [randomSeed] = useState(() => Math.random());
  const [providersOpen, setProvidersOpen] = useState(false);
  const resetTicketRef = useRef<(() => void) | null>(null);

  const moodIds = useMemo(
    () => (moods ? (moods.split(',') as MoodId[]) : []),
    [moods],
  );

  const maxMinutes = useMemo(() => {
    const d = Durations.find((d) => d.id === (duration as DurationId));
    return d?.minutes ?? Number.POSITIVE_INFINITY;
  }, [duration]);

  const attentionFilter = attention as AttentionLevelId | undefined;

  const results = useMemo(
    () =>
      wantItems.filter((item) => {
        if (
          moodIds.length > 0 &&
          !moodIds.some((mood) => item.moodTags.includes(mood))
        )
          return false;
        if (item.runtime > maxMinutes) return false;
        if (attentionFilter && item.attentionLevel !== attentionFilter)
          return false;
        return true;
      }),
    [wantItems, moodIds, maxMinutes, attentionFilter],
  );

  const topIndex = pickRandom ? Math.floor(randomSeed * results.length) : 0;
  const topPick = results[topIndex];
  const others = results.filter((_, index) => index !== topIndex);

  const conditions = [
    moodIds
      .map((id) => Moods.find((m) => m.id === id)?.shortLabel)
      .filter(Boolean)
      .join('・'),
    Durations.find((d) => d.id === duration)?.label,
    AttentionLevels.find((a) => a.id === attentionFilter)?.label,
  ]
    .filter(Boolean)
    .join(' / ');

  const header = (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        onClick={() => router.back()}
        aria-label="戻る"
        data-testid="back-button"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-border text-text-primary hover:border-text-secondary transition-colors"
      >
        <CaretLeftIcon size={20} aria-hidden="true" />
      </button>
      <p className="font-mono text-xs leading-relaxed text-text-secondary">
        {pickRandom ? 'おまかせ' : conditions || 'すべての気分'}
        <br />
        見たいリストから {formatCount(results.length)}作品
      </p>
    </div>
  );

  if (FORCE_SKELETON || isLoading) {
    // TEMP: skeleton debug
    return (
      <div className="flex flex-col gap-5 px-5 pt-4 lg:px-0">
        {header}
        <ResultsContentSkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 px-5 pt-4 pb-8 lg:px-0">
      {header}
      <p className="sr-only">{results.length}件ヒット</p>

      {!topPick ? (
        <EmptyState
          icon={MagnifyingGlassIcon}
          title="一致する作品がありません"
          description="別の条件で作品を追加してみてください"
        />
      ) : (
        // PC では「今夜の一本」を左に固定し、ほかの候補を右に並べる
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start lg:gap-12 lg:pt-2">
          <div className="flex flex-col gap-5 lg:sticky lg:top-8">
            <m.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="font-serif font-extrabold text-[26px] text-text-primary"
            >
              今夜はこれにしよう
            </m.h1>

            <AdmitTicket
              key={topPick.watchlistId}
              item={topPick}
              onAdmit={({ reset }) => {
                resetTicketRef.current = reset;
                setProvidersOpen(true);
              }}
            />
          </div>

          {others.length > 0 && (
            <section className="flex flex-col gap-2.5 lg:pt-3">
              <p className="text-[13px] text-text-secondary">
                <span className="font-mono text-gold">ALSO </span>
                ほかの候補
              </p>
              {others.map((item, index) => (
                <m.div
                  key={item.watchlistId}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + index * 0.05, duration: 0.4 }}
                >
                  <ContentCard
                    item={item}
                    variant="horizontal"
                    highlightMoods={moodIds}
                  />
                </m.div>
              ))}
            </section>
          )}

          <WatchProvidersSheet
            open={providersOpen}
            onOpenChange={(open) => {
              setProvidersOpen(open);
              if (!open) resetTicketRef.current?.();
            }}
            tmdbId={topPick.tmdbId}
            contentType={topPick.type === 'movie' ? 'movie' : 'tv'}
          />
        </div>
      )}
    </div>
  );
}

export default function ResultsPage() {
  return (
    <div className="max-w-4xl mx-auto lg:max-w-6xl">
      <Suspense fallback={<ResultsContentSkeleton />}>
        <ResultsContent />
      </Suspense>
    </div>
  );
}
