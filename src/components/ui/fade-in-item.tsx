'use client';

import { m, useReducedMotion } from 'motion/react';

import type { ReactNode } from 'react';

interface FadeInItemProps {
  index?: number;
  children: ReactNode;
  className?: string;
}

/** リストの各行を少しずつ遅らせて、下からふわっと出す */
export function FadeInItem({
  index = 0,
  children,
  className,
}: FadeInItemProps) {
  const reduceMotion = useReducedMotion();
  return (
    <m.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: Math.min(index, 10) * 0.045,
        duration: 0.42,
        ease: [0.3, 0.7, 0.2, 1],
      }}
    >
      {children}
    </m.div>
  );
}
