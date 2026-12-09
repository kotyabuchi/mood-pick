'use client';

import { memo } from 'react';
import { CheckIcon } from '@phosphor-icons/react/ssr';
import { m } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';

import { MoodStamp } from './mood-stamp';
import { StarRating } from './star-rating';
import { StreamingBadge } from './streaming-badge';
import { UrgencyBadge } from './urgency-badge';

import { Moods } from '@/constants/theme';
import { cn } from '@/lib/cn';
import { ticketSerial } from '@/lib/ticket';

import type {
  Content,
  ContentDetail,
  MoodId,
  SearchResult,
  WatchlistItem,
  WatchProviderSummary,
} from '@/types';

interface ContentCardProps {
  item: WatchlistItem | Content | ContentDetail | SearchResult;
  variant: 'horizontal' | 'poster' | 'list-item';
  href?: string;
  highlightMoods?: MoodId[];
  showExpiration?: boolean;
  showRating?: boolean;
  showMemo?: boolean;
  showAddButton?: boolean;
  /** 見たいリストに追加済みなら「追加」ボタンの代わりに「追加済み」を表示する */
  isAdded?: boolean;
  onAddPress?: () => void;
  /** 見放題で見られる配信サービス (horizontal のみ表示) */
  providers?: WatchProviderSummary[];
}

function ContentCardInner({
  item,
  variant,
  href,
  highlightMoods,
  showExpiration,
  showRating,
  showMemo,
  showAddButton,
  isAdded,
  onAddPress,
  providers,
}: ContentCardProps) {
  const itemMemo = 'memo' in item ? (item as WatchlistItem).memo : null;
  const rating = 'rating' in item ? (item as WatchlistItem).rating : null;

  const cardLink =
    href ??
    `/detail/${item.tmdbId}?type=${item.type === 'anime' ? 'tv' : item.type}`;

  if (variant === 'horizontal') {
    const meta = [
      'genre' in item && item.genre,
      'runtime' in item && item.runtime ? `${item.runtime}分` : null,
      item.year ? `${item.year}年` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    const stream = item.streaming[0];
    return (
      <m.div
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.985 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      >
        <Link
          href={cardLink}
          className="theme-paper relative flex rounded-sm bg-paper text-ink"
        >
          <div className="flex flex-1 min-w-0 gap-3 p-2.5">
            <div className="relative w-[52px] h-[78px] shrink-0 overflow-hidden rounded-[2px] bg-ink/20">
              <Image
                src={item.posterUrl}
                alt={item.title}
                fill
                className="object-cover"
                sizes="52px"
              />
            </div>
            <div className="flex flex-col gap-1 min-w-0">
              <h3 className="text-[15px] font-bold leading-snug line-clamp-2">
                {item.title}
              </h3>
              {meta && (
                <p className="font-mono text-[11px] text-ink-muted">{meta}</p>
              )}
              {item.moodTags.length > 0 && (
                <div className="flex gap-1.5 flex-wrap">
                  {Moods.filter((m) => item.moodTags.includes(m.id)).map(
                    (mood) => (
                      <MoodStamp
                        key={mood.id}
                        moodId={mood.id}
                        className={cn(
                          highlightMoods?.includes(mood.id) &&
                            'bg-paper-light shadow-[0_0_0_1px_currentColor]',
                        )}
                      />
                    ),
                  )}
                </div>
              )}
              {providers && providers.length > 0 && (
                <ul
                  aria-label="見放題で見られる配信サイト"
                  className="flex flex-wrap gap-1"
                >
                  {providers.map((provider) => (
                    <li key={provider.id}>
                      <Image
                        src={`https://image.tmdb.org/t/p/w92${provider.logoPath}`}
                        alt={provider.name}
                        title={provider.name}
                        width={20}
                        height={20}
                        className="size-5 rounded-[4px]"
                      />
                    </li>
                  ))}
                </ul>
              )}
              {showMemo && itemMemo && (
                <p className="text-xs text-ink-muted line-clamp-1">
                  {itemMemo}
                </p>
              )}
              {showRating && rating && (
                <div>
                  <StarRating rating={rating} />
                </div>
              )}
            </div>
          </div>
          <div className="flex w-[78px] shrink-0 flex-col items-center justify-center gap-1.5 border-l-2 border-dashed border-perforation px-1">
            {stream ? (
              <StreamingBadge
                service={stream.service}
                expiresAt={stream.expiresAt}
              />
            ) : (
              <span className="font-mono text-[11px] text-ink-muted">
                {ticketSerial(item.tmdbId)}
              </span>
            )}
            {showExpiration &&
              item.streaming
                .filter(
                  (s): s is typeof s & { expiresAt: string } => !!s.expiresAt,
                )
                .map((s) => (
                  <UrgencyBadge key={s.service} expiresAt={s.expiresAt} />
                ))}
          </div>
          <span
            aria-hidden="true"
            className="ticket-notch -top-[7px] right-[71px] h-3.5 w-3.5"
          />
          <span
            aria-hidden="true"
            className="ticket-notch -bottom-[7px] right-[71px] h-3.5 w-3.5"
          />
        </Link>
      </m.div>
    );
  }

  if (variant === 'poster') {
    return (
      <Link href={cardLink} className="block group">
        <m.div
          whileHover={{ y: -4, rotate: -0.6 }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="relative aspect-[2/3] overflow-hidden rounded-[3px] bg-surface-light shadow-[0_8px_20px_rgba(0,0,0,0.35)]"
        >
          <Image
            src={item.posterUrl}
            alt={item.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 33vw, 200px"
          />
        </m.div>
        <p className="text-[13px] font-bold text-text-primary mt-1.5 line-clamp-1">
          {item.title}
        </p>
        {item.streaming[0] && (
          <p className="font-mono text-[11px] text-gold">
            {item.streaming[0].service}
          </p>
        )}
        {showMemo && itemMemo && (
          <p className="font-mono text-[11px] text-gold line-clamp-1">
            {itemMemo}
          </p>
        )}
      </Link>
    );
  }

  // variant === "list-item"
  return (
    <div className="flex items-center py-2">
      <Link href={cardLink} className="flex items-center flex-1 min-w-0 gap-3">
        <div className="relative w-[60px] h-[90px] shrink-0">
          <Image
            src={item.posterUrl}
            alt={item.title}
            fill
            className="object-cover rounded"
            sizes="60px"
          />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold text-text-primary line-clamp-2">
            {item.title}
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">
            {[
              'genre' in item && item.genre,
              'runtime' in item && item.runtime ? `${item.runtime}分` : null,
              item.year ? `${item.year}年` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </Link>
      {showAddButton && isAdded && (
        <span className="ml-2 inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-text-secondary">
          <CheckIcon size={14} weight="bold" aria-hidden="true" />
          追加済み
        </span>
      )}
      {showAddButton && !isAdded && (
        <button
          type="button"
          onClick={onAddPress}
          className={cn(
            'ml-2 text-gold font-semibold text-sm shrink-0',
            'hover:text-gold-light transition-colors',
          )}
        >
          追加
        </button>
      )}
    </div>
  );
}

export const ContentCard = memo(ContentCardInner);
