'use client';

import { motion } from 'motion/react';

import { useTicketTear } from './use-ticket-tear';

import { cn } from '@/lib/cn';

import type { ReactNode } from 'react';

interface TearTicketButtonProps {
  children: ReactNode;
  /** 切り終わったあとに呼ぶ。Promise を返すとアニメーションと並行して待つ */
  onTear: (helpers: { reset: () => void }) => void | Promise<void>;
  disabled?: boolean;
  /** 半券に書く文字 */
  stubLabel?: ReactNode;
  className?: string;
}

/**
 * 右に半券 (ADMIT ONE) が付いた臙脂のボタン。
 * 押すとミシン目から半券がちぎれて落ち、本体が少し揺れてから onTear を呼ぶ。
 */
export function TearTicketButton({
  children,
  onTear,
  disabled,
  stubLabel = (
    <>
      ADMIT
      <br />
      ONE
    </>
  ),
  className,
}: TearTicketButtonProps) {
  const { scope, tear, reset, isTorn } =
    useTicketTear<HTMLDivElement>('vertical');

  const handleClick = async () => {
    if (isTorn || disabled) return;
    await tear();
    await onTear({ reset });
  };

  return (
    <div ref={scope} className={cn('relative flex h-14', className)}>
      <motion.button
        type="button"
        data-tear="main"
        onClick={handleClick}
        disabled={disabled}
        whileTap={{ scale: 0.98 }}
        className="flex-1 flex items-center justify-center gap-2 rounded-l-sm bg-accent text-on-accent text-base font-bold tracking-wider hover:bg-accent-hover transition-colors disabled:opacity-60"
      >
        {children}
      </motion.button>
      <span
        aria-hidden="true"
        data-tear="stub"
        className="w-[76px] flex items-center justify-center text-center rounded-r-sm border-l-2 border-dashed border-on-accent/50 bg-accent text-on-accent font-mono font-semibold text-[10px] tracking-[0.15em] leading-[1.3] origin-top-left"
      >
        {stubLabel}
      </span>
    </div>
  );
}
