import {
  IBM_Plex_Mono,
  Noto_Sans_JP,
  Shippori_Mincho_B1,
} from 'next/font/google';

import { AppProviders } from '@/components/providers/app-providers';

import type { Metadata, Viewport } from 'next';
import './globals.css';

const notoSansJp = Noto_Sans_JP({
  weight: ['400', '500', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-noto-sans-jp',
});

const shippori = Shippori_Mincho_B1({
  weight: ['600', '800'],
  display: 'swap',
  preload: false,
  variable: '--font-shippori',
});

const plexMono = IBM_Plex_Mono({
  weight: ['500', '600'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-plex-mono',
});

export const metadata: Metadata = {
  title: {
    default: 'MoodPick',
    template: '%s | MoodPick',
  },
  description: '気分で選ぶ動画ウォッチリスト',
  manifest: '/manifest.json',
  icons: {
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'MoodPick',
  },
};

export const viewport: Viewport = {
  themeColor: '#1E1B18',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${notoSansJp.variable} ${shippori.variable} ${plexMono.variable}`}
    >
      <body className="font-sans antialiased max-w-[100dvw] overflow-x-hidden">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-accent focus:text-on-accent focus:px-4 focus:py-2 focus:rounded focus:text-sm focus:font-semibold"
        >
          コンテンツにスキップ
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
