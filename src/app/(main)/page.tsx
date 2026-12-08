'use client';

import { useMemo } from 'react';
import {
  FilmSlateIcon,
  SlidersHorizontalIcon,
} from '@phosphor-icons/react/ssr';
import { m } from 'motion/react';
import Link from 'next/link';

import { HeaderActions } from '@/components/layout/header-actions';
import { ContentCard } from '@/components/ui/content-card';
import { EmptyState } from '@/components/ui/empty-state';
import { HorizontalCarousel } from '@/components/ui/horizontal-carousel';
import { FORCE_SKELETON, HomePageSkeleton } from '@/components/ui/skeletons';
import { UrgencyBadge } from '@/components/ui/urgency-badge';
import { MoodColors, Moods } from '@/constants/theme';
import { useWatchlist } from '@/hooks/use-watchlist';
import { formatCount } from '@/lib/ticket';
import { daysUntil } from '@/lib/utils';

const EASE = [0.3, 0.7, 0.2, 1] as const;

/** 気分を選ぶ小さなチケット */
function MoodTicketGrid() {
  return (
    <div className="grid grid-cols-3 gap-2.5 lg:grid-cols-6 lg:gap-4">
      {Moods.map((mood, index) => (
        <m.div
          key={mood.id}
          initial={{ opacity: 0, y: 14, rotate: index % 2 ? 1.5 : -1.5 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{
            delay: 0.05 + index * 0.05,
            duration: 0.45,
            ease: EASE,
          }}
          whileHover={{ y: -3, rotate: index % 2 ? 0.8 : -0.8 }}
          whileTap={{ scale: 0.95 }}
        >
          <Link
            href={`/results?moods=${mood.id}`}
            className="relative flex h-[78px] flex-col justify-between rounded-sm bg-paper px-3.5 py-2.5 lg:h-[112px] lg:px-4 lg:py-3.5"
          >
            <span className="font-mono text-[11px] tracking-[0.1em] text-ink-muted">
              No.{formatCount(index + 1)}
            </span>
            <span
              className="font-serif font-extrabold text-[19px] lg:text-2xl"
              style={{ color: MoodColors[mood.id] }}
            >
              {mood.shortLabel}
            </span>
            <span
              aria-hidden="true"
              className="ticket-notch -left-[7px] top-8 h-3.5 w-3.5 lg:top-[49px]"
            />
            <span
              aria-hidden="true"
              className="ticket-notch -right-[7px] top-8 h-3.5 w-3.5 lg:top-[49px]"
            />
          </Link>
        </m.div>
      ))}
      <m.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.45, ease: EASE }}
        whileTap={{ scale: 0.95 }}
      >
        <Link
          href="/search"
          className="flex h-[78px] flex-col justify-between rounded-sm border border-dashed lg:h-[112px] lg:px-4 lg:py-3.5 border-[#6A6052] px-3.5 py-2.5 text-gold hover:border-gold transition-colors"
        >
          <SlidersHorizontalIcon size={16} aria-hidden="true" />
          <span className="text-[13px] text-text-primary">時間・集中度</span>
        </Link>
      </m.div>
    </div>
  );
}

export default function HomePage() {
  const { data: watchingItems = [], isLoading: watchingLoading } =
    useWatchlist('watching');
  const { data: wantItems = [], isLoading: wantLoading } = useWatchlist('want');

  const expiringItems = useMemo(
    () =>
      wantItems.filter((i) =>
        i.streaming.some(
          (s) =>
            s.expiresAt &&
            daysUntil(s.expiresAt) <= 7 &&
            daysUntil(s.expiresAt) >= 0,
        ),
      ),
    [wantItems],
  );

  const isEmpty = watchingItems.length === 0 && wantItems.length === 0;

  return (
    <div className="max-w-4xl mx-auto lg:max-w-6xl">
      {/* ヘッダー */}
      <header className="flex items-center justify-between px-5 pt-5 pb-2 lg:px-0 lg:pt-6">
        <div className="lg:hidden">
          <h1 className="font-serif font-extrabold text-2xl text-text-primary">
            MoodPick
          </h1>
          <p className="font-mono text-[10px] tracking-[0.3em] text-gold">
            CINEMA LIST
          </p>
        </div>
        <div className="hidden lg:block">
          <p className="mb-1 font-mono text-[11px] tracking-[0.2em] text-gold">
            NOW SHOWING
          </p>
          <h1 className="font-serif font-extrabold text-[28px] text-text-primary">
            ホーム
          </h1>
        </div>
        <HeaderActions />
      </header>

      {FORCE_SKELETON || wantLoading || watchingLoading ? ( // TEMP: skeleton debug
        <HomePageSkeleton />
      ) : isEmpty ? (
        <EmptyState
          icon={FilmSlateIcon}
          title="まだ作品がありません"
          description="気分に合わせて作品を探してみましょう"
          action={{ label: '作品を探す', href: '/search' }}
        />
      ) : (
        <div className="flex flex-col gap-7 pt-5 pb-8">
          {/* 気分で選ぶ */}
          {wantItems.length > 0 && (
            <section className="flex flex-col gap-4 px-5 lg:px-0">
              <div>
                <p className="mb-1.5 font-mono text-xs text-text-secondary">
                  見たいリスト · {wantItems.length}作品
                </p>
                <m.h2
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="font-serif font-extrabold text-[30px] text-text-primary lg:text-[36px]"
                >
                  今日の気分は？
                </m.h2>
              </div>
              <MoodTicketGrid />
            </section>
          )}

          {/* 視聴中セクション */}
          {watchingItems.length > 0 && (
            <HorizontalCarousel title="視聴中" count={watchingItems.length}>
              {watchingItems.map((item) => (
                <div key={item.watchlistId} className="w-[124px] shrink-0">
                  <ContentCard item={item} variant="poster" showMemo />
                </div>
              ))}
            </HorizontalCarousel>
          )}

          {/* 配信終了まもなくセクション */}
          {expiringItems.length > 0 && (
            <HorizontalCarousel
              title="配信終了まもなく"
              count={expiringItems.length}
            >
              {expiringItems.map((item) => {
                const expiringStream = item.streaming.find(
                  (s) =>
                    s.expiresAt &&
                    daysUntil(s.expiresAt) <= 7 &&
                    daysUntil(s.expiresAt) >= 0,
                );
                return (
                  <div key={item.watchlistId} className="w-[100px] shrink-0">
                    <div className="relative">
                      <ContentCard item={item} variant="poster" />
                      {expiringStream?.expiresAt && (
                        <div className="absolute top-2 left-2">
                          <UrgencyBadge expiresAt={expiringStream.expiresAt} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </HorizontalCarousel>
          )}

          {/* PC は画面に余裕があるので見たいリストもポスターで並べる */}
          {wantItems.length > 0 && (
            <div className="hidden lg:block">
              <HorizontalCarousel title="見たいリスト" count={wantItems.length}>
                {wantItems.slice(0, 12).map((item) => (
                  <ContentCard
                    key={item.watchlistId}
                    item={item}
                    variant="poster"
                  />
                ))}
              </HorizontalCarousel>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
