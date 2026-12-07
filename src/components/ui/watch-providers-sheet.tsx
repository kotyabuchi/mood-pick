'use client';

import { ArrowSquareOutIcon } from '@phosphor-icons/react/ssr';
import { motion } from 'motion/react';
import Image from 'next/image';

import { BottomSheet } from './bottom-sheet';

import { useWatchProviders } from '@/hooks/use-watch-providers';
import { ticketSerial } from '@/lib/ticket';

import type { TmdbWatchProvider } from '@/types/tmdb';

interface WatchProvidersSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tmdbId: number;
  contentType: 'movie' | 'tv';
}

const SECTION_LABELS: Record<string, { en: string; ja: string }> = {
  flatrate: { en: 'SUBSCRIPTION', ja: '定額' },
  rent: { en: 'RENTAL', ja: 'レンタル' },
  buy: { en: 'BUY', ja: '購入' },
};

const SECTION_KEYS = ['flatrate', 'rent', 'buy'] as const;

function ProviderTickets({
  providers,
  link,
  offset,
}: {
  providers: TmdbWatchProvider[];
  link: string;
  offset: number;
}) {
  return (
    <div className="flex flex-col gap-2">
      {providers.map((provider, index) => (
        <motion.div
          key={provider.provider_id}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{
            delay: 0.1 + (offset + index) * 0.05,
            type: 'spring',
            stiffness: 380,
            damping: 30,
          }}
          className="relative flex rounded-sm bg-paper-light border border-paper-line"
        >
          <div className="flex flex-1 min-w-0 items-center gap-3 px-3 py-2.5">
            <Image
              src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
              alt=""
              width={36}
              height={36}
              className="rounded-[3px]"
            />
            <span className="text-[15px] font-bold text-ink truncate">
              {provider.provider_name}
            </span>
          </div>
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${provider.provider_name}で今すぐ見る`}
            className="flex w-[96px] shrink-0 items-center justify-center border-l-2 border-dashed border-perforation text-[13px] font-bold text-accent hover:bg-accent/5"
          >
            今すぐ見る
          </a>
          <span
            aria-hidden="true"
            className="absolute -top-2 right-[89px] h-3.5 w-3.5 rounded-full bg-paper"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-2 right-[89px] h-3.5 w-3.5 rounded-full bg-paper"
          />
        </motion.div>
      ))}
    </div>
  );
}

const SKELETON_KEYS = ['sk-1', 'sk-2', 'sk-3', 'sk-4'];

function SkeletonGrid() {
  return (
    <div className="space-y-4">
      <div className="h-4 w-16 bg-surface-light rounded animate-pulse" />
      <div className="grid grid-cols-4 gap-3">
        {SKELETON_KEYS.map((key) => (
          <div key={key} className="flex flex-col items-center gap-1.5">
            <div className="w-12 h-12 bg-paper-line/50 rounded-sm animate-pulse" />
            <div className="h-2.5 w-10 bg-surface-light rounded animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function WatchProvidersSheet({
  open,
  onOpenChange,
  tmdbId,
  contentType,
}: WatchProvidersSheetProps) {
  const {
    data: providers,
    isLoading,
    isError,
    refetch,
  } = useWatchProviders(tmdbId, contentType);

  const hasProviders =
    providers &&
    SECTION_KEYS.some((key) => providers[key] && providers[key].length > 0);

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="どこで見る？"
      serial={ticketSerial(tmdbId)}
      perforated
    >
      {isLoading ? (
        <SkeletonGrid />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-6">
          <p className="text-sm text-text-secondary">
            配信情報の取得に失敗しました
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="text-sm text-gold font-semibold hover:underline"
          >
            再試行
          </button>
        </div>
      ) : !providers || !hasProviders ? (
        <p className="text-sm text-text-secondary text-center py-6">
          配信情報が見つかりません
        </p>
      ) : (
        <div className="space-y-5">
          {SECTION_KEYS.map((key, sectionIndex) => {
            const list = providers[key];
            if (!list || list.length === 0) return null;
            return (
              <div key={key}>
                <p className="text-[13px] text-ink-muted mb-2">
                  <span className="font-mono text-accent">
                    {SECTION_LABELS[key].en}{' '}
                  </span>
                  {SECTION_LABELS[key].ja}
                </p>
                <ProviderTickets
                  providers={list}
                  link={providers.link}
                  offset={sectionIndex * 3}
                />
              </div>
            );
          })}

          <a
            href={providers.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3 rounded-sm border border-border text-sm font-semibold text-text-primary hover:bg-surface-light transition-colors"
          >
            JustWatchで開く
            <ArrowSquareOutIcon size={16} />
          </a>

          <p className="text-[10px] text-text-disabled text-center">
            配信情報はTMDb提供・JustWatch経由
          </p>
        </div>
      )}
    </BottomSheet>
  );
}
