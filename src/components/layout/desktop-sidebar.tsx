'use client';

import {
  BellSimpleIcon,
  GearSixIcon,
  HouseSimpleIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  RssIcon,
  ShuffleIcon,
} from '@phosphor-icons/react/ssr';
import { m } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { NotificationBadge } from '@/components/ui/notification-badge';
import { UserAvatar } from '@/components/ui/user-avatar';
import { useOwnProfile } from '@/hooks/use-profile';
import { cn } from '@/lib/cn';
import { formatCount } from '@/lib/ticket';

import type { Icon } from '@phosphor-icons/react';

interface SidebarItem {
  href: string;
  label: string;
  icon: Icon;
  badge?: boolean;
}

const NAV_ITEMS: SidebarItem[] = [
  { href: '/', label: 'ホーム', icon: HouseSimpleIcon },
  { href: '/list', label: 'リスト', icon: ListBulletsIcon },
  { href: '/search', label: '探す', icon: MagnifyingGlassIcon },
  { href: '/feed', label: 'フィード', icon: RssIcon },
  { href: '/notifications', label: '通知', icon: BellSimpleIcon, badge: true },
];

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname.startsWith(href);
}

/**
 * PC (lg 以上) の左サイドバー。劇場のプログラム (演目表) のように番号付きで並べ、
 * 選んでいる項目には生成りの紙が滑って敷かれる。
 * スマホのクイック操作 (+ボタン) と、ヘッダーの通知・プロフィールもここにまとめる。
 */
export function DesktopSidebar() {
  const pathname = usePathname();
  const { data: profile } = useOwnProfile();
  const profileActive = pathname.startsWith('/profile');
  const settingsActive = pathname.startsWith('/settings');

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 h-dvh sticky top-0 border-r border-border bg-surface">
      {/* ロゴ (小さなチケット) */}
      <Link
        href="/"
        className="relative mx-5 mt-6 mb-7 block rounded-sm bg-paper px-4 py-3 text-ink shadow-[0_8px_20px_rgba(0,0,0,0.35)]"
      >
        <span className="flex justify-between font-mono text-[10px] tracking-[0.2em] text-ink-muted">
          <span>ADMIT ONE</span>
          <span>★</span>
        </span>
        <span className="mt-1 block font-serif font-extrabold text-[26px] leading-tight text-accent">
          MoodPick
        </span>
        <span className="font-mono text-[10px] tracking-[0.3em] text-ink-muted">
          CINEMA LIST
        </span>
        <span
          aria-hidden="true"
          className="ticket-notch -left-[7px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 [--notch-bg:var(--color-surface)]"
        />
        <span
          aria-hidden="true"
          className="ticket-notch -right-[7px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 [--notch-bg:var(--color-surface)]"
        />
      </Link>

      <p className="mx-6 mb-2 font-mono text-[10px] tracking-[0.3em] text-gold">
        PROGRAM
      </p>
      <nav aria-label="メインナビゲーション" className="px-3 space-y-0.5">
        {NAV_ITEMS.map((item, index) => {
          const active = isActivePath(pathname, item.href);
          const ItemIcon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex h-11 items-center gap-3 rounded-sm px-3 text-sm transition-colors',
                active
                  ? 'text-ink font-bold'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-light',
              )}
            >
              {active && (
                <m.span
                  layoutId="sidebar-active"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-sm bg-paper shadow-[0_2px_8px_rgba(0,0,0,0.25)]"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  'relative w-5 font-mono text-[10px]',
                  active ? 'text-accent' : 'text-text-disabled',
                )}
              >
                {formatCount(index + 1)}
              </span>
              <span className="relative">
                <ItemIcon
                  size={20}
                  weight={active ? 'bold' : 'regular'}
                  aria-hidden="true"
                />
                {item.badge && <NotificationBadge />}
              </span>
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* スマホの「+」ボタンにあるクイック操作 */}
      <div className="mx-5 mt-7 flex flex-col gap-2">
        <Link
          href="/search?focus=title"
          className="flex h-11 items-center justify-center gap-2 rounded-sm bg-accent text-sm font-bold text-on-accent hover:bg-accent-hover transition-colors"
        >
          <PlusIcon size={16} weight="bold" aria-hidden="true" />
          見たいに追加
        </Link>
        <Link
          href="/results?pick=random"
          className="flex h-11 items-center justify-center gap-2 rounded-sm border border-gold text-sm text-gold-light hover:bg-gold-subtle transition-colors"
        >
          <ShuffleIcon size={16} aria-hidden="true" />
          おまかせで1本
        </Link>
      </div>

      {/* プロフィールと設定 */}
      <div className="mt-auto flex items-center gap-1 border-t border-dashed border-border p-3">
        <Link
          href="/profile"
          aria-current={profileActive ? 'page' : undefined}
          className={cn(
            'flex min-w-0 flex-1 items-center gap-3 rounded-sm p-2 transition-colors',
            profileActive ? 'bg-surface-light' : 'hover:bg-surface-light',
          )}
        >
          <span className="shrink-0">
            <UserAvatar
              uri={profile?.avatar_url}
              name={profile?.name || undefined}
              size={40}
            />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-bold text-text-primary">
              {profile?.name || 'プロフィール'}
            </span>
            {profile?.handle && (
              <span className="truncate font-mono text-[11px] text-text-secondary">
                @{profile.handle}
              </span>
            )}
          </span>
        </Link>
        <Link
          href="/settings"
          aria-label="設定"
          aria-current={settingsActive ? 'page' : undefined}
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-sm transition-colors',
            settingsActive
              ? 'bg-surface-light text-text-primary'
              : 'text-text-secondary hover:bg-surface-light hover:text-text-primary',
          )}
        >
          <GearSixIcon size={20} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}
