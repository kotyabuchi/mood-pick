'use client';

import { CheckIcon, PlusIcon } from '@phosphor-icons/react/ssr';
import { m } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';

import { useTrendingMovies } from '@/hooks/use-trending-movies';
import { cn } from '@/lib/cn';

import type { Content } from '@/types';

interface TrendingTop10Props {
  items: Content[] | undefined;
  isLoading: boolean;
  isError: boolean;
  isAdded: (item: Content) => boolean;
  onAddPress: (item: Content) => void;
}

interface TrendingTop10SectionProps {
  isAdded: (item: Content) => boolean;
  onAddPress: (item: Content) => void;
}

/** データ取得込みの Top10 セクション */
export function TrendingTop10Section({
  isAdded,
  onAddPress,
}: TrendingTop10SectionProps) {
  const { data, isLoading, isError } = useTrendingMovies();
  return (
    <TrendingTop10
      items={data}
      isLoading={isLoading}
      isError={isError}
      isAdded={isAdded}
      onAddPress={onAddPress}
    />
  );
}

/** 探す画面の「今週の話題作 Top10」。スマホは横スクロール、PC は5列×2段 */
export function TrendingTop10({
  items,
  isLoading,
  isError,
  isAdded,
  onAddPress,
}: TrendingTop10Props) {
  // 取れなかったときは気分で探す本題の邪魔をしないよう何も出さない
  if (isError || (!isLoading && (items?.length ?? 0) === 0)) return null;

  return (
    <section
      aria-labelledby="trending-heading"
      className="pt-4 pb-8 lg:border-t lg:border-dashed lg:border-border lg:pt-8"
    >
      <div className="mx-5 mb-3 flex items-end justify-between border-b border-border pb-2 lg:mx-0">
        <div>
          <p className="mb-0.5 font-mono text-[11px] tracking-[0.2em] text-gold">
            NOW TRENDING
          </p>
          <h2
            id="trending-heading"
            className="font-serif text-[19px] text-text-primary"
          >
            今週の話題作 <span className="font-mono text-[15px]">Top10</span>
          </h2>
        </div>
        <p className="font-mono text-[10px] text-text-disabled">TMDb 週間</p>
      </div>

      <div className="w-full overflow-x-auto scrollbar-thin lg:overflow-visible">
        <ol className="flex gap-4 px-5 pb-1 lg:grid lg:grid-cols-5 lg:gap-x-6 lg:gap-y-7 lg:px-0">
          {isLoading || !items
            ? Array.from({ length: 5 }, (_, i) => (
                <li
                  key={`trending-skeleton-${i.toString()}`}
                  className="w-[124px] shrink-0 animate-pulse lg:w-auto"
                  data-testid="trending-skeleton"
                >
                  <div className="aspect-[2/3] rounded-[3px] bg-surface-light" />
                  <div className="mt-2 h-3 w-3/4 rounded bg-surface-light" />
                </li>
              ))
            : items.map((item, index) => (
                <TrendingItem
                  key={item.id}
                  item={item}
                  rank={index + 1}
                  added={isAdded(item)}
                  onAddPress={() => onAddPress(item)}
                />
              ))}
        </ol>
      </div>
    </section>
  );
}

interface TrendingItemProps {
  item: Content;
  rank: number;
  added: boolean;
  onAddPress: () => void;
}

function TrendingItem({ item, rank, added, onAddPress }: TrendingItemProps) {
  return (
    <li className="relative w-[124px] shrink-0 lg:w-auto">
      <Link href={`/detail/${item.tmdbId}?type=movie`} className="group block">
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
            sizes="(max-width: 1024px) 124px, 220px"
          />
          {/* 順位は劇場の座席番号札のような生成りの札で */}
          <span
            className="theme-paper absolute top-0 left-0 rounded-br-[3px] bg-paper px-1.5 pt-0.5 pb-1 font-mono text-[10px] tracking-[0.12em] text-ink"
            aria-hidden="true"
          >
            No.
            <span className="font-serif text-[17px] font-extrabold leading-none tracking-normal text-accent">
              {rank.toString().padStart(2, '0')}
            </span>
          </span>
        </m.div>
        <p className="mt-1.5 line-clamp-1 text-[13px] font-bold text-text-primary">
          <span className="sr-only">{rank}位 </span>
          {item.title}
        </p>
        {item.year > 0 && (
          <p className="font-mono text-[11px] text-text-secondary">
            {item.year}
          </p>
        )}
      </Link>
      {added ? (
        <span
          className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-background/80 text-gold"
          role="img"
          aria-label={`${item.title}は追加済み`}
        >
          <CheckIcon size={14} weight="bold" />
        </span>
      ) : (
        <button
          type="button"
          onClick={onAddPress}
          aria-label={`${item.title}を見たいに追加`}
          className={cn(
            'absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full',
            'bg-accent text-on-accent shadow-[0_2px_6px_rgba(0,0,0,0.4)] hover:bg-accent-hover transition-colors',
          )}
        >
          <PlusIcon size={14} weight="bold" />
        </button>
      )}
    </li>
  );
}
