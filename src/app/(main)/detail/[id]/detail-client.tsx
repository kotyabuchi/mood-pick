'use client';

import { useCallback, useRef, useState } from 'react';
import {
  CaretLeftIcon,
  DotsThreeIcon,
  PlayIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react/ssr';
import { AnimatePresence, m } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { TearTicketButton } from '@/components/ticket/tear-ticket-button';
import { AddToWatchlistDialog } from '@/components/ui/add-to-watchlist-dialog';
import { ContentCredits } from '@/components/ui/content-credits';
import { EmptyState } from '@/components/ui/empty-state';
import { MoodStamp } from '@/components/ui/mood-stamp';
import { DetailSkeleton, FORCE_SKELETON } from '@/components/ui/skeletons';
import { StatusChangeDialog } from '@/components/ui/status-change-dialog';
import { StreamingBadge } from '@/components/ui/streaming-badge';
import { WatchProvidersSheet } from '@/components/ui/watch-providers-sheet';
import { Moods } from '@/constants/theme';
import { useContentDetail } from '@/hooks/use-content-detail';
import { useWatchlistItem } from '@/hooks/use-watchlist';
import { useUpdateMemo } from '@/hooks/use-watchlist-mutations';
import { cn } from '@/lib/cn';
import { formatRuntime } from '@/lib/ticket';

import type { ContentType, MoodId } from '@/types';

interface DetailClientProps {
  tmdbId: number;
  contentType: string;
}

export function DetailClient({ tmdbId, contentType }: DetailClientProps) {
  const router = useRouter();
  const type = (contentType === 'tv' ? 'tv' : 'movie') as ContentType;

  const { content, isLoading: tmdbLoading } = useContentDetail(tmdbId, type);
  const { data: watchlistData, isLoading: watchlistLoading } =
    useWatchlistItem(tmdbId);
  const updateMemo = useUpdateMemo();

  const item = content ?? watchlistData;
  const watchlistItem = watchlistData;

  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [watchProvidersOpen, setWatchProvidersOpen] = useState(false);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleStatusAction = useCallback(() => {
    if (!item) return;
    if (watchlistItem) {
      setStatusDialogOpen(true);
    } else {
      setAddDialogOpen(true);
    }
  }, [item, watchlistItem]);

  const memoRef = useRef<HTMLTextAreaElement>(null);
  const resetTearRef = useRef<(() => void) | null>(null);

  const handleMemoBlur = useCallback(() => {
    if (watchlistItem && memoRef.current) {
      updateMemo.mutate({
        tmdbId,
        memo: memoRef.current.value || null,
      });
    }
  }, [watchlistItem, tmdbId, updateMemo]);

  if (FORCE_SKELETON || tmdbLoading || (watchlistLoading && !item)) {
    // TEMP: skeleton debug
    return <DetailSkeleton />;
  }

  if (!item) {
    return (
      <div>
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={handleBack}
            data-testid="back-button"
            className="text-text-primary hover:text-text-secondary"
          >
            <CaretLeftIcon size={24} />
          </button>
        </div>
        <EmptyState icon={WarningCircleIcon} title="作品が見つかりません" />
      </div>
    );
  }

  const statusLabel = (() => {
    if (!watchlistItem) return '見たいに追加';
    switch (watchlistItem.status) {
      case 'want':
        return '視聴開始';
      case 'watching':
        return '途中まで見た';
      case 'watched':
      case 'dropped':
        return 'もう一度見る';
      default:
        return '見たいに追加';
    }
  })();

  const moodIds = Moods.filter((m) =>
    item.moodTags.includes(m.id as MoodId),
  ).map((m) => m.id as MoodId);

  const meta = [
    item.year ? String(item.year) : null,
    item.runtime ? formatRuntime(item.runtime) : null,
    item.genre || null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="relative min-h-screen">
      <div className="pb-10">
        {/* 背景 (ポスターをぼかして劇場の幕のように) */}
        <div className="relative h-[210px] overflow-hidden lg:h-[300px] lg:rounded-b-md">
          <m.div
            initial={{ scale: 1.15, opacity: 0 }}
            animate={{ scale: 1.05, opacity: 1 }}
            transition={{ duration: 0.9, ease: [0.3, 0.7, 0.2, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={item.posterUrl}
              alt=""
              fill
              className="object-cover blur-[2px] brightness-[0.55]"
              sizes="100vw"
              priority
            />
          </m.div>
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />

          {/* ヘッダーオーバーレイ */}
          <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 pt-4">
            <button
              type="button"
              onClick={handleBack}
              data-testid="back-button"
              aria-label="戻る"
              className="flex h-11 w-11 items-center justify-center rounded-sm bg-background/90 text-text-primary hover:text-gold transition-colors"
            >
              <CaretLeftIcon size={20} aria-hidden="true" />
            </button>
            <DetailMenu
              itemId={item.id}
              canChangeStatus={!!watchlistItem}
              onChangeStatus={() => setStatusDialogOpen(true)}
            />
          </div>
        </div>

        {/* コンテンツ情報 (PC では左に大きなポスター、右に情報) */}
        <div className="relative z-10 -mt-16 px-5 max-w-4xl mx-auto lg:-mt-44 lg:grid lg:max-w-6xl lg:grid-cols-[200px_minmax(0,1fr)] lg:items-start lg:gap-8 lg:px-8 xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-12">
          <m.div
            initial={{ y: 32, rotate: -3, opacity: 0 }}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
            className="relative hidden aspect-[2/3] w-full overflow-hidden rounded-[2px] border-4 border-paper bg-surface-light shadow-[0_18px_40px_rgba(0,0,0,0.55)] lg:sticky lg:top-8 lg:block"
          >
            <Image
              src={item.posterUrl}
              alt={item.title}
              fill
              className="object-cover"
              sizes="240px"
            />
          </m.div>
          <div className="flex flex-col gap-5 lg:gap-6 lg:pt-28">
            <div className="flex items-end gap-4">
              <m.div
                initial={{ y: 24, rotate: -3, opacity: 0 }}
                animate={{ y: 0, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                className="relative h-[156px] w-[104px] shrink-0 lg:hidden overflow-hidden rounded-[2px] border-[3px] border-paper bg-surface-light shadow-[0_12px_28px_rgba(0,0,0,0.5)]"
              >
                <Image
                  src={item.posterUrl}
                  alt={item.title}
                  fill
                  className="object-cover"
                  sizes="104px"
                />
              </m.div>
              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12, duration: 0.45 }}
                className="flex min-w-0 flex-col gap-1.5 pb-0.5"
              >
                <h1 className="font-serif font-extrabold text-2xl leading-snug text-text-primary lg:text-[34px]">
                  {item.title}
                </h1>
                {meta && (
                  <p className="font-mono text-xs text-text-secondary">
                    {meta}
                  </p>
                )}
                {moodIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {moodIds.map((moodId) => (
                      <MoodStamp
                        key={moodId}
                        moodId={moodId}
                        variant="filled"
                        size="md"
                      />
                    ))}
                  </div>
                )}
              </m.div>
            </div>

            {/* 主要アクション */}
            <div className="flex flex-col gap-3 lg:max-w-2xl xl:grid xl:grid-cols-[minmax(0,1fr)_200px]">
              <TearTicketButton
                onTear={({ reset }) => {
                  resetTearRef.current = reset;
                  setWatchProvidersOpen(true);
                }}
              >
                <PlayIcon size={14} weight="fill" aria-hidden="true" />
                今すぐ見る
              </TearTicketButton>
              <button
                type="button"
                onClick={handleStatusAction}
                className="h-12 rounded-sm border border-gold text-[15px] text-gold-light hover:bg-gold-subtle transition-colors lg:h-14"
              >
                {statusLabel}
              </button>
            </div>

            {/* 配信サービス */}
            {item.streaming.length > 0 && (
              <div className="flex flex-col gap-2.5">
                <p className="text-[13px] text-text-secondary">
                  <span className="font-mono text-gold">NOW SHOWING </span>
                  配信中
                </p>
                <div className="flex flex-wrap gap-2">
                  {item.streaming.map((s) => (
                    <StreamingBadge
                      key={s.service}
                      service={s.service}
                      expiresAt={s.expiresAt}
                      size="md"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* あらすじ */}
            <section className="flex flex-col gap-2">
              <h2 className="text-[13px] text-text-secondary">
                <span className="font-mono text-gold">STORY </span>
                あらすじ
              </h2>
              <p
                className={cn(
                  'text-sm leading-[1.75] text-[#D8CFBD]',
                  !synopsisExpanded && 'line-clamp-3 lg:line-clamp-none',
                )}
              >
                {item.synopsis}
              </p>
              {!synopsisExpanded && (
                <button
                  type="button"
                  onClick={() => setSynopsisExpanded(true)}
                  className="self-start text-xs text-gold hover:text-gold-light lg:hidden"
                >
                  もっと見る
                </button>
              )}
            </section>

            {/* 主演・スタッフ / 出演 (TMDb のクレジット) */}
            {content?.credits && <ContentCredits credits={content.credits} />}

            {/* メモ */}
            <section className="flex flex-col gap-2">
              <label
                htmlFor="detail-memo"
                className="text-[13px] text-text-secondary"
              >
                <span className="font-mono text-gold">MEMO </span>
                メモ
              </label>
              <textarea
                id="detail-memo"
                ref={memoRef}
                className="w-full resize-none rounded-sm border border-dashed border-[#6A6052] bg-transparent px-3.5 py-3 text-sm text-text-primary placeholder:text-text-disabled outline-none focus:border-gold"
                placeholder="この作品についてのメモを残す..."
                rows={3}
                defaultValue={watchlistItem?.memo ?? ''}
                onBlur={handleMemoBlur}
              />
            </section>
          </div>
        </div>
      </div>

      <AddToWatchlistDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        content={item}
      />

      {watchlistItem && (
        <StatusChangeDialog
          open={statusDialogOpen}
          onOpenChange={setStatusDialogOpen}
          tmdbId={tmdbId}
          currentStatus={watchlistItem.status}
        />
      )}

      <WatchProvidersSheet
        open={watchProvidersOpen}
        onOpenChange={(open) => {
          setWatchProvidersOpen(open);
          if (!open) resetTearRef.current?.();
        }}
        tmdbId={tmdbId}
        contentType={type === 'anime' ? 'tv' : type}
      />
    </div>
  );
}

interface DetailMenuProps {
  itemId: string;
  canChangeStatus: boolean;
  onChangeStatus: () => void;
}

/** 右上の「…」メニュー (紙のポップオーバー) */
function DetailMenu({
  itemId,
  canChangeStatus,
  onChangeStatus,
}: DetailMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        data-testid="menu-button"
        aria-label="メニュー"
        aria-expanded={menuOpen}
        className="flex h-11 w-11 items-center justify-center rounded-sm bg-background/90 text-text-primary hover:text-gold transition-colors"
      >
        <DotsThreeIcon size={22} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {menuOpen && (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40 appearance-none bg-transparent border-none cursor-default"
              onClick={() => setMenuOpen(false)}
              aria-label="メニューを閉じる"
            />
            <m.div
              initial={{ opacity: 0, y: -6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              style={{ originX: 1, originY: 0 }}
              className="theme-paper absolute right-0 top-12 z-50 min-w-[180px] overflow-hidden rounded-md bg-paper text-ink shadow-[0_18px_40px_rgba(0,0,0,0.5)]"
            >
              {canChangeStatus && (
                <>
                  <button
                    type="button"
                    className="w-full text-left px-4 py-3 text-sm font-bold hover:bg-paper-light"
                    onClick={() => {
                      setMenuOpen(false);
                      onChangeStatus();
                    }}
                  >
                    ステータス変更
                  </button>
                  <div className="border-t border-dashed border-perforation" />
                </>
              )}
              <Link
                href={`/recommend/${itemId}`}
                className="block px-4 py-3 text-sm font-bold hover:bg-paper-light"
                onClick={() => setMenuOpen(false)}
              >
                友達におすすめ
              </Link>
            </m.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
