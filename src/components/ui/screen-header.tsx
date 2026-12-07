'use client';

import { CaretLeftIcon } from '@phosphor-icons/react/ssr';
import { useRouter } from 'next/navigation';

import type { ComponentType, ReactNode } from 'react';

type IconComponent = ComponentType<{
  size?: string | number;
  className?: string;
}>;

interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  showBack?: boolean;
  rightIcon?: IconComponent;
  onRightPress?: () => void;
  rightAction?: ReactNode;
}

export function ScreenHeader({
  title,
  onBack,
  showBack,
  rightIcon: RightIcon,
  onRightPress,
  rightAction,
}: ScreenHeaderProps) {
  const router = useRouter();

  const handleBack = onBack ?? (() => router.back());

  return (
    <header className="flex items-center justify-between gap-2 px-5 pt-4 pb-3 lg:px-0">
      <div className="min-w-11">
        {(showBack ?? !!onBack) && (
          <button
            type="button"
            onClick={handleBack}
            data-testid="back-button"
            aria-label="戻る"
            className="flex h-11 w-11 items-center justify-center rounded-sm border border-border text-text-primary hover:border-text-secondary transition-colors"
          >
            <CaretLeftIcon size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      <h1 className="font-serif font-extrabold text-xl text-text-primary flex-1 text-center">
        {title}
      </h1>
      <div className="min-w-11 flex justify-end">
        {rightAction ??
          (RightIcon && onRightPress && (
            <button
              type="button"
              onClick={onRightPress}
              data-testid="right-button"
              className="text-text-primary hover:text-text-secondary transition-colors"
            >
              <RightIcon size={24} />
            </button>
          ))}
      </div>
    </header>
  );
}
