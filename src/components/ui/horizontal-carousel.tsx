'use client';

import { motion } from 'motion/react';

import { formatCount } from '@/lib/ticket';

interface HorizontalCarouselProps {
  title: string;
  icon?: React.ReactNode;
  count?: number;
  showSeeAll?: boolean;
  onSeeAll?: () => void;
  children: React.ReactNode;
}

/** 明朝の見出しと横に流れる一列 */
export function HorizontalCarousel({
  title,
  icon,
  count,
  showSeeAll,
  onSeeAll,
  children,
}: HorizontalCarouselProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, ease: [0.3, 0.7, 0.2, 1] }}
      className="mb-4"
    >
      <div className="flex items-baseline justify-between mx-5 mb-3 pb-2 border-b border-border lg:mx-0">
        <div className="flex items-center gap-1.5 text-gold">
          {icon}
          <h2 className="font-serif text-[19px] text-text-primary">{title}</h2>
          {count !== undefined && (
            <span
              data-testid="carousel-count"
              className="font-mono text-[13px] text-text-secondary"
            >
              {formatCount(count)}
            </span>
          )}
        </div>
        {showSeeAll && (
          <button
            type="button"
            onClick={onSeeAll}
            className="text-[13px] text-gold hover:text-gold-light transition-colors"
          >
            すべて見る
          </button>
        )}
      </div>
      <div className="w-full overflow-x-auto scrollbar-thin">
        <div className="flex gap-3 px-5 pb-1 lg:px-0">{children}</div>
      </div>
    </motion.section>
  );
}
