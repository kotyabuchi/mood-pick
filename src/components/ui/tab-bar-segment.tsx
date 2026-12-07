'use client';

import { useId } from 'react';
import { Tabs } from '@ark-ui/react/tabs';
import { motion } from 'motion/react';

import { cn } from '@/lib/cn';

interface TabBarSegmentProps {
  tabs: { id: string; label: string; count?: number }[];
  activeId: string;
  onTabChange: (id: string) => void;
}

/** 紙色の札が左右に滑るセグメント切り替え */
export function TabBarSegment({
  tabs,
  activeId,
  onTabChange,
}: TabBarSegmentProps) {
  const layoutId = useId();

  return (
    <Tabs.Root
      value={activeId}
      onValueChange={(details) => onTabChange(details.value)}
    >
      <Tabs.List className="flex border border-border rounded-sm overflow-hidden">
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <Tabs.Trigger
              key={tab.id}
              value={tab.id}
              className={cn(
                'relative flex-1 h-11 px-3 text-center text-sm transition-colors duration-200',
                active
                  ? 'text-ink font-bold'
                  : 'text-text-secondary hover:text-text-primary',
              )}
            >
              {active && (
                <motion.span
                  layoutId={`segment-${layoutId}`}
                  aria-hidden="true"
                  className="absolute inset-0 bg-paper"
                  transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                />
              )}
              <span className="relative">
                {tab.label}
                {tab.count !== undefined ? ` ${tab.count}` : ''}
              </span>
            </Tabs.Trigger>
          );
        })}
      </Tabs.List>
    </Tabs.Root>
  );
}
