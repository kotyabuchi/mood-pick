'use client';

import { useOptimistic, useState, useTransition } from 'react';
import {
  ArrowCounterClockwiseIcon,
  CheckCircleIcon,
  PlayIcon,
  TrashIcon,
  XCircleIcon,
} from '@phosphor-icons/react/ssr';
import { motion } from 'motion/react';

import { BottomSheet } from './bottom-sheet';

import {
  useRemoveFromWatchlist,
  useUpdateWatchlistStatus,
} from '@/hooks/use-watchlist-mutations';
import { cn } from '@/lib/cn';
import { ticketSerial } from '@/lib/ticket';

import type { WatchStatus } from '@/types';

const STATUS_OPTIONS = [
  {
    id: 'watching',
    label: '視聴中にする',
    hint: '続きから見る',
    icon: PlayIcon,
  },
  {
    id: 'watched',
    label: '見終わった',
    hint: '「見た」に記録します',
    icon: CheckCircleIcon,
  },
  {
    id: 'dropped',
    label: '合わなくてやめた',
    hint: '離脱として記録します',
    icon: XCircleIcon,
  },
  {
    id: 'want',
    label: '見たいに戻す',
    hint: 'あとでまた見る',
    icon: ArrowCounterClockwiseIcon,
  },
  {
    id: 'remove',
    label: 'リストから削除',
    hint: '元に戻せません',
    icon: TrashIcon,
  },
] as const;

const STATUS_LABELS: Record<WatchStatus, string> = {
  want: '見たい',
  watching: '視聴中',
  watched: '見た',
  dropped: 'やめた',
};

interface StatusChangeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tmdbId: number;
  currentStatus?: WatchStatus;
}

export function StatusChangeDialog({
  open,
  onOpenChange,
  tmdbId,
  currentStatus,
}: StatusChangeDialogProps) {
  const updateStatus = useUpdateWatchlistStatus();
  const removeItem = useRemoveFromWatchlist();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [optimisticError, setOptimisticError] = useOptimistic(error);

  const filteredOptions = STATUS_OPTIONS.filter(
    (option) => option.id !== currentStatus,
  );

  const handleSelect = (optionId: string) => {
    startTransition(async () => {
      setOptimisticError(null);
      try {
        if (optionId === 'remove') {
          await removeItem.mutateAsync(tmdbId);
        } else if (optionId === 'watching') {
          await updateStatus.mutateAsync({
            tmdbId,
            updates: {
              status: 'watching',
              watched_at: null,
              dropped_at: null,
            },
          });
        } else if (optionId === 'watched') {
          await updateStatus.mutateAsync({
            tmdbId,
            updates: {
              status: 'watched',
              watched_at: new Date().toISOString(),
              dropped_at: null,
            },
          });
        } else if (optionId === 'dropped') {
          await updateStatus.mutateAsync({
            tmdbId,
            updates: {
              status: 'dropped',
              dropped_at: new Date().toISOString(),
              watched_at: null,
            },
          });
        } else if (optionId === 'want') {
          await updateStatus.mutateAsync({
            tmdbId,
            updates: {
              status: 'want',
              watched_at: null,
              dropped_at: null,
            },
          });
        }
        onOpenChange(false);
      } catch {
        setError('ステータスの変更に失敗しました。もう一度お試しください。');
      }
    });
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="ステータスを変更"
      serial={ticketSerial(tmdbId)}
      perforated
    >
      {currentStatus && (
        <div className="flex items-center gap-2.5 mb-3">
          <span className="text-[13px] text-ink-muted">いま</span>
          <span className="px-2.5 py-0.5 border border-ink-muted rounded-[3px] text-[13px]">
            {STATUS_LABELS[currentStatus]}
          </span>
        </div>
      )}

      {optimisticError && (
        <p role="alert" className="text-xs text-error text-center mb-3">
          {optimisticError}
        </p>
      )}

      <div className="flex flex-col">
        {filteredOptions.map((option, index) => {
          const Icon = option.icon;
          return (
            <motion.button
              key={option.id}
              type="button"
              onClick={() => handleSelect(option.id)}
              disabled={isPending}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + index * 0.04, duration: 0.3 }}
              whileTap={{ scale: 0.98 }}
              className={cn(
                'flex items-center gap-3 min-h-14 px-3 py-2 rounded-sm text-left transition-colors',
                'hover:bg-paper-light disabled:opacity-50',
                option.id === 'remove' ? 'text-accent' : 'text-ink',
              )}
            >
              <Icon
                size={22}
                className="text-accent shrink-0"
                aria-hidden="true"
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-[15px] font-bold">{option.label}</span>
                <span className="text-xs text-ink-muted">{option.hint}</span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
