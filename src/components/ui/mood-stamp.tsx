import { MoodColors, Moods } from '@/constants/theme';
import { cn } from '@/lib/cn';

import type { MoodId } from '@/types';

interface MoodStampProps {
  moodId: MoodId;
  /** outline: 紙の上の枠線スタンプ / filled: 暗地の上に紙色の札 */
  variant?: 'outline' | 'filled';
  size?: 'sm' | 'md';
  className?: string;
}

/** 表示専用の気分タグ (インクのスタンプ) */
export function MoodStamp({
  moodId,
  variant = 'outline',
  size = 'sm',
  className,
}: MoodStampProps) {
  const mood = Moods.find((m) => m.id === moodId);
  if (!mood) return null;
  const color = MoodColors[moodId];
  return (
    <span
      style={{
        color,
        borderColor: variant === 'outline' ? color : undefined,
      }}
      className={cn(
        'inline-flex items-center px-[7px] py-px rounded-[2px] font-serif font-extrabold leading-snug',
        variant === 'outline' ? 'border-[1.5px]' : 'bg-paper',
        size === 'sm' ? 'text-[11px]' : 'text-xs',
        className,
      )}
    >
      {mood.shortLabel}
    </span>
  );
}
