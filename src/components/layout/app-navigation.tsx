'use client';

import { DesktopSidebar } from './desktop-sidebar';
import { FloatingNav } from './floating-nav';

/** PC はサイドバー、スマホは浮いたカプセルのボトムナビ */
export function AppNavigation() {
  return (
    <>
      <DesktopSidebar />
      <FloatingNav />
    </>
  );
}
