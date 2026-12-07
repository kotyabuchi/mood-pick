'use client';

import { motion } from 'motion/react';

import { cn } from '@/lib/cn';

interface AdmittedStampProps {
  className?: string;
  /** true のとき表示した瞬間に押すアニメーションを再生する */
  animateIn?: boolean;
  /** useTicketTear で動かすときは true (初期状態は非表示) */
  controlled?: boolean;
  label?: string;
}

/** 臙脂のインクで押される「ADMITTED」のスタンプ */
export function AdmittedStamp({
  className,
  animateIn,
  controlled,
  label = 'ADMITTED',
}: AdmittedStampProps) {
  return (
    <motion.span
      aria-hidden="true"
      data-tear={controlled ? 'stamp' : undefined}
      initial={
        controlled
          ? { opacity: 0, rotate: -10 }
          : animateIn
            ? { opacity: 0, scale: 1.8, rotate: -10 }
            : false
      }
      animate={
        controlled
          ? undefined
          : { opacity: 1, scale: [1.8, 0.94, 1], rotate: -10 }
      }
      transition={{ duration: 0.42, delay: 0.12, ease: [0.3, 0.7, 0.2, 1] }}
      className={cn(
        'inline-block px-2.5 py-1 border-[2.5px] border-accent rounded-sm text-accent font-mono font-semibold tracking-[0.15em] pointer-events-none select-none',
        className,
      )}
    >
      {label}
    </motion.span>
  );
}
