'use client';

import { ProfileSetupGuard } from '@/components/guards/profile-setup-guard';
import { AppNavigation } from '@/components/layout/app-navigation';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <ProfileSetupGuard
        navigation={<AppNavigation />}
        mainClassName="flex-1 min-w-0 pb-32 lg:px-10 lg:pb-12 xl:px-14"
      >
        {children}
      </ProfileSetupGuard>
    </div>
  );
}
