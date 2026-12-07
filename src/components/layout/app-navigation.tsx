'use client';

import {
  BellSimpleIcon,
  HouseSimpleIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon,
  RssIcon,
  UserIcon,
} from '@phosphor-icons/react/ssr';
import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { FloatingNav } from './floating-nav';

import { cn } from '@/lib/cn';

const sidebarItems = [
  { href: '/', icon: HouseSimpleIcon, label: 'ホーム' },
  { href: '/list', icon: ListBulletsIcon, label: 'リスト' },
  { href: '/search', icon: MagnifyingGlassIcon, label: '探す' },
  { href: '/feed', icon: RssIcon, label: 'フィード' },
  { href: '/notifications', icon: BellSimpleIcon, label: '通知' },
  { href: '/profile', icon: UserIcon, label: 'プロフィール' },
];

export function AppNavigation() {
  const pathname = usePathname();

  return (
    <>
      {/* デスクトップサイドバー */}
      <aside className="hidden lg:flex flex-col w-60 h-screen sticky top-0 bg-surface border-r border-border p-4">
        <div className="mb-8 px-3">
          <p className="font-serif font-extrabold text-2xl text-text-primary">
            MoodPick
          </p>
          <p className="font-mono text-[10px] tracking-[0.3em] text-gold">
            CINEMA LIST
          </p>
        </div>
        <nav aria-label="メインナビゲーション" className="flex-1 space-y-1">
          {sidebarItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm font-medium transition-colors',
                  isActive
                    ? 'text-ink font-bold'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-light',
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active"
                    aria-hidden="true"
                    className="absolute inset-0 rounded-sm bg-paper"
                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                  />
                )}
                <item.icon
                  size={20}
                  weight={isActive ? 'bold' : 'regular'}
                  aria-hidden="true"
                  className="relative"
                />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* モバイル: 浮いたカプセルのボトムナビ */}
      <FloatingNav />
    </>
  );
}
