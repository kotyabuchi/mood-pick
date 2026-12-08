'use client';

import { Drawer } from '@ark-ui/react/drawer';
import { Portal } from '@ark-ui/react/portal';
import { XIcon } from '@phosphor-icons/react/ssr';

import { cn } from '@/lib/cn';

import type { ReactNode } from 'react';

interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  /** タイトル右に出す通し番号 (例: No.0129) */
  serial?: string;
  /** タイトルの下にミシン目を引く */
  perforated?: boolean;
  children: ReactNode;
  className?: string;
}

/**
 * 紙のチケットのようなボトムシート。
 * Ark UI の Drawer を使い、ハンドル (Grabber) でもシート全体でもスワイプで閉じられる。
 * PC (lg 以上) では globals.css で画面中央のダイアログ風に表示する。
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  serial,
  perforated,
  children,
  className,
}: BottomSheetProps) {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content
            className={cn(
              'theme-paper relative w-full max-w-lg bg-paper rounded-t-2xl',
              'px-5 pb-[calc(env(safe-area-inset-bottom)+28px)] lg:px-7 lg:pt-7 lg:pb-7',
              'max-h-[88dvh] overflow-y-auto overscroll-contain',
              'shadow-[0_-18px_40px_rgba(0,0,0,0.45)]',
              className,
            )}
          >
            <Drawer.Grabber className="lg:hidden flex h-7 w-20 mx-auto items-center justify-center cursor-grab active:cursor-grabbing touch-none">
              <Drawer.GrabberIndicator className="block h-[5px] w-10 rounded-full bg-perforation" />
            </Drawer.Grabber>

            <Drawer.CloseTrigger
              aria-label="シートを閉じる"
              className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-sm text-ink-muted hover:text-ink transition-colors"
            >
              <XIcon size={18} aria-hidden="true" />
            </Drawer.CloseTrigger>

            {(title || serial) && (
              <div
                className={cn(
                  'flex items-baseline justify-between gap-3 pr-10',
                  perforated &&
                    'pb-3.5 mb-4 border-b-2 border-dashed border-perforation',
                  !perforated && 'mb-3',
                )}
              >
                {title && (
                  <Drawer.Title className="font-serif font-extrabold text-[21px] text-ink">
                    {title}
                  </Drawer.Title>
                )}
                {serial && (
                  <span className="font-mono text-[11px] text-ink-muted shrink-0">
                    {serial}
                  </span>
                )}
              </div>
            )}
            {description && (
              <Drawer.Description className="text-xs text-ink-muted mb-4">
                {description}
              </Drawer.Description>
            )}

            {children}
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
}

export type { BottomSheetProps };
