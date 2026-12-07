'use client';

import { useEffect, useOptimistic, useState, useTransition } from 'react';
import { SpinnerGapIcon } from '@phosphor-icons/react/ssr';
import Image from 'next/image';

import { BottomSheet } from './bottom-sheet';
import { MoodChip } from './mood-chip';

import { useTicketToast } from '@/components/providers/ticket-toast-provider';
import { TearTicketButton } from '@/components/ticket/tear-ticket-button';
import { Moods } from '@/constants/theme';
import { useContentDetail } from '@/hooks/use-content-detail';
import { useAddToWatchlist } from '@/hooks/use-watchlist-mutations';
import { formatRuntime, ticketSerial } from '@/lib/ticket';

import type { Content, ContentDetail, ContentType, MoodId } from '@/types';

function isContentDetail(c: Content): c is ContentDetail {
  return 'genre' in c && 'runtime' in c;
}

interface AddToWatchlistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  content?: Content | null;
  tmdbId?: number | null;
  contentType?: ContentType | null;
}

export function AddToWatchlistDialog({
  open,
  onOpenChange,
  content: providedContent,
  tmdbId,
  contentType,
}: AddToWatchlistDialogProps) {
  const needsFetch = !providedContent || !isContentDetail(providedContent);
  const resolvedTmdbId = providedContent?.tmdbId ?? tmdbId ?? null;
  const resolvedType = providedContent?.type ?? contentType ?? null;
  const { content: fetchedContent, isLoading } = useContentDetail(
    needsFetch ? resolvedTmdbId : null,
    needsFetch ? resolvedType : null,
  );
  const content =
    providedContent && isContentDetail(providedContent)
      ? providedContent
      : fetchedContent;
  const addToWatchlist = useAddToWatchlist();
  const { showToast } = useTicketToast();

  const [selectedMoods, setSelectedMoods] = useState<MoodId[]>(
    content?.moodTags ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [optimisticError, setOptimisticError] = useOptimistic(error);

  useEffect(() => {
    if (open) {
      setError(null);
      if (content?.moodTags) {
        setSelectedMoods(content.moodTags);
      }
    }
  }, [open, content]);

  const handleMoodToggle = (moodId: MoodId) => {
    setSelectedMoods((prev) =>
      prev.includes(moodId)
        ? prev.filter((m) => m !== moodId)
        : [...prev, moodId],
    );
  };

  const handleAdd = async ({ reset }: { reset: () => void }) => {
    if (!content) return;

    startTransition(async () => {
      setOptimisticError(null);

      try {
        await addToWatchlist.mutateAsync({
          content: { ...content, moodTags: selectedMoods },
          status: 'want',
        });
        onOpenChange(false);
        showToast({ message: '見たいに追加しました', stamp: true });
      } catch {
        reset();
        setError('追加に失敗しました。もう一度お試しください。');
      }
    });
  };

  const meta = content
    ? [
        content.year ? String(content.year) : null,
        content.runtime ? formatRuntime(content.runtime) : null,
        content.genre || null,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="見たいに追加"
      serial={content ? ticketSerial(content.tmdbId) : undefined}
    >
      {isLoading ? (
        <div className="flex justify-center py-8">
          <SpinnerGapIcon
            size={32}
            className="animate-spin text-accent"
            data-testid="loading-indicator"
          />
        </div>
      ) : !content ? (
        <div className="text-center py-8">
          <p className="text-ink-muted">作品が見つかりません</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex gap-3 pb-4 border-b-2 border-dashed border-perforation">
            <div className="relative w-14 h-[84px] shrink-0 overflow-hidden rounded-[2px] bg-ink/20">
              {content.posterUrl && (
                <Image
                  src={content.posterUrl}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="56px"
                />
              )}
            </div>
            <div className="flex flex-col gap-1 min-w-0">
              <p className="text-base font-bold text-ink line-clamp-2">
                {content.title}
              </p>
              {meta && (
                <p className="font-mono text-xs text-ink-muted">{meta}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-[13px] font-bold text-ink">
              気分タグ{' '}
              <span className="font-normal text-ink-muted">
                · ジャンルから自動で付けました
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {Moods.map((mood) => (
                <MoodChip
                  key={mood.id}
                  tone="paper"
                  mood={{ id: mood.id, label: mood.shortLabel }}
                  selected={selectedMoods.includes(mood.id as MoodId)}
                  onPress={() => handleMoodToggle(mood.id as MoodId)}
                />
              ))}
            </div>
          </div>

          {optimisticError && (
            <p role="alert" className="text-xs text-error text-center">
              {optimisticError}
            </p>
          )}

          <TearTicketButton
            className="mt-1"
            onTear={handleAdd}
            disabled={isPending}
          >
            {isPending ? '追加中...' : '見たいに追加'}
          </TearTicketButton>
        </div>
      )}
    </BottomSheet>
  );
}
