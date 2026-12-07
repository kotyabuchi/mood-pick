import withSerwistInit from '@serwist/next';

const withSerwist = withSerwistInit({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
  additionalPrecacheEntries: [
    { url: '/~offline', revision: crypto.randomUUID() },
  ],
});

export default withSerwist({
  allowedDevOrigins: ['*.trycloudflare.com'],
  turbopack: {},
  images: {
    // Workers 無料プランでは画像最適化 (Cloudflare Images) を使わず、TMDb 等の CDN から直接配信する
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },
});
