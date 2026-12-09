'use client';

import Image from 'next/image';

import { cn } from '@/lib/cn';

import type { ProviderOption } from '@/lib/tmdb/watch-providers';

interface ProviderFilterProps {
  options: ProviderOption[];
  selectedIds: string[];
  /** 選択中のサービス名 (件数表示用) */
  activeNames: string[];
  /** 絞り込み後の作品数 */
  matchCount: number;
  onToggle: (id: string) => void;
  onClear: () => void;
}

const LOGO_BASE_URL = 'https://image.tmdb.org/t/p/w92';

/**
 * 配信サービスでの絞り込み。スマホはロゴのみ、PC (lg+) はロゴ＋名前。
 */
export function ProviderFilter({
  options,
  selectedIds,
  activeNames,
  matchCount,
  onToggle,
  onClear,
}: ProviderFilterProps) {
  const selected = new Set(selectedIds);
  const hasSelection = selected.size > 0;

  return (
    <section aria-label="配信サイトで絞り込み" className="mb-3 lg:mb-4">
      <div className="flex items-center justify-between px-5 lg:hidden">
        <p className="font-mono text-[11px] tracking-[0.16em] text-text-secondary">
          WHERE TO WATCH · 見放題
        </p>
        {hasSelection && (
          <button
            type="button"
            onClick={onClear}
            className="py-1 text-xs text-gold hover:text-gold-light"
          >
            解除
          </button>
        )}
      </div>
      <div className="flex gap-3.5 overflow-x-auto px-5 pt-2.5 pb-1 lg:flex-wrap lg:items-center lg:gap-2 lg:overflow-visible lg:px-0 lg:pt-0">
        <span className="hidden mr-1.5 font-mono text-[11px] tracking-[0.16em] text-text-secondary lg:inline">
          WHERE TO WATCH · 見放題
        </span>
        {options.map((option) => {
          const isSelected = selected.has(option.id);
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${option.name}（${option.count}作品）`}
              title={option.name}
              onClick={() => onToggle(option.id)}
              className={cn(
                'relative shrink-0 rounded-[10px] border-2 p-[2px] transition-opacity',
                'lg:flex lg:h-9 lg:items-center lg:gap-1.5 lg:rounded-full lg:border lg:py-0 lg:pr-3 lg:pl-1',
                isSelected
                  ? 'border-gold lg:bg-paper lg:border-paper lg:text-ink'
                  : 'border-transparent lg:border-border lg:text-text-primary',
                hasSelection && !isSelected && 'opacity-45 lg:opacity-100',
              )}
            >
              <Image
                src={`${LOGO_BASE_URL}${option.logoPath}`}
                alt=""
                width={40}
                height={40}
                className="size-10 rounded-[7px] lg:size-7 lg:rounded-full"
              />
              <span className="hidden text-[13px] font-bold whitespace-nowrap lg:inline">
                {option.name}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'absolute -top-2 -right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold',
                  'lg:static lg:h-auto lg:min-w-0 lg:bg-transparent lg:px-0 lg:text-[11px] lg:font-medium lg:opacity-75',
                  isSelected
                    ? 'bg-gold text-background lg:text-ink'
                    : 'bg-surface-light text-text-primary',
                )}
              >
                {option.count}
              </span>
            </button>
          );
        })}
        {hasSelection && (
          <button
            type="button"
            onClick={onClear}
            className="hidden px-2 py-1 text-[13px] text-gold hover:text-gold-light lg:inline"
          >
            解除
          </button>
        )}
      </div>
      {hasSelection && (
        <p className="mt-2.5 px-5 text-xs text-text-secondary lg:mt-3 lg:px-0">
          {activeNames.join('・')}で見られる {matchCount} 作品
        </p>
      )}
    </section>
  );
}
