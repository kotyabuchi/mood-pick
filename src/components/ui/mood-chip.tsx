'use client';

import { CheckIcon } from '@phosphor-icons/react/ssr';
import { motion } from 'motion/react';

import { MoodColors } from '@/constants/theme';
import { cn } from '@/lib/cn';

import type { ComponentType } from 'react';

type IconComponent = ComponentType<{
  size?: string | number;
  className?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}>;

interface MoodChipProps {
  mood: { id: string; icon?: IconComponent; label: string };
  selected: boolean;
  onPress: () => void;
  /**
   * paper: 紙の上 (シート内)。インク色のスタンプ風
   * dark: 劇場の暗地の上。選ぶと紙色に反転する
   */
  tone?: 'paper' | 'dark';
}

function moodColor(id: string): string {
  return id in MoodColors
    ? MoodColors[id as keyof typeof MoodColors]
    : 'currentColor';
}

/** 気分タグ。インクのスタンプのような見た目で、押すと少し沈む */
export function MoodChip({
  mood,
  selected,
  onPress,
  tone = 'dark',
}: MoodChipProps) {
  const color = moodColor(mood.id);

  if (tone === 'paper') {
    return (
      <motion.button
        type="button"
        onClick={onPress}
        aria-pressed={selected}
        whileTap={{ scale: 0.94, rotate: -2 }}
        style={{
          borderColor: color,
          backgroundColor: selected ? color : 'transparent',
          color: selected ? '#F4ECDA' : color,
        }}
        className="h-10 px-3.5 border-2 rounded-[3px] font-serif font-extrabold text-[15px] transition-colors"
      >
        {mood.label}
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={onPress}
      aria-pressed={selected}
      whileTap={{ scale: 0.95 }}
      style={selected ? { color } : undefined}
      className={cn(
        'inline-flex items-center gap-2 h-11 px-3.5 rounded-[3px] border text-sm font-bold transition-colors',
        selected
          ? 'bg-paper border-paper font-serif font-extrabold'
          : 'border-border text-text-primary hover:border-text-secondary',
      )}
    >
      {selected ? (
        <CheckIcon size={14} weight="bold" aria-hidden="true" />
      ) : (
        <span
          aria-hidden="true"
          className="w-[7px] h-[7px] rounded-full shadow-[0_0_0_2px_var(--color-paper)]"
          style={{ backgroundColor: color }}
        />
      )}
      {mood.label}
    </motion.button>
  );
}

export type { MoodChipProps };
