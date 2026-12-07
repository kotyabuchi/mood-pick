'use client';

import { BellSimpleIcon, UserIcon } from '@phosphor-icons/react/ssr';
import Image from 'next/image';
import Link from 'next/link';

import { NotificationBadge } from '@/components/ui/notification-badge';
import { useOwnProfile } from '@/hooks/use-profile';

/** ヘッダー右の通知とプロフィール (ボトムナビから移した2つ) */
export function HeaderActions() {
  const { data: profile } = useOwnProfile();

  return (
    <div className="flex items-center gap-2 lg:hidden">
      <Link
        href="/notifications"
        aria-label="通知"
        data-testid="notification-bell"
        className="relative flex h-11 w-11 items-center justify-center rounded-sm border border-border text-text-primary hover:border-text-secondary transition-colors"
      >
        <BellSimpleIcon size={22} aria-hidden="true" />
        <NotificationBadge />
      </Link>
      <Link
        href="/profile"
        aria-label="プロフィール"
        className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#4A3D33] text-paper"
      >
        {profile?.avatar_url ? (
          <Image
            src={profile.avatar_url}
            alt=""
            fill
            sizes="44px"
            className="object-cover"
          />
        ) : (
          <UserIcon size={20} aria-hidden="true" />
        )}
      </Link>
    </div>
  );
}
