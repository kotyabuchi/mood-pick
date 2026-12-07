'use client';

import { motion } from 'motion/react';

import { cn } from '@/lib/cn';

interface DurationChipProps {
  item: { id: string; label: string };
  selected: boolean;
  onPress: () => void;
}

export function DurationChip({ item, selected, onPress }: DurationChipProps) {
  return (
    <motion.button
      type="button"
      onClick={onPress}
      aria-pressed={selected}
      whileTap={{ scale: 0.95 }}
      className={cn(
        'inline-flex items-center justify-center h-11 px-4 rounded-[3px] border text-sm transition-colors',
        selected
          ? 'bg-paper border-paper text-ink font-bold'
          : 'border-border text-text-primary hover:border-text-secondary',
      )}
    >
      {item.label}
    </motion.button>
  );
}
