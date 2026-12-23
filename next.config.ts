import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  experimental: { globalNotFound: true },
  turbopack: {
    // The v7 look of the 404 page (step 3.4) takes the place of today's; `templates/not-found-page.ts` says why.
    resolveAlias:
      process.env.NEXT_PUBLIC_SITE_DESIGN === 'v7'
        ? { '@/templates/not-found-page': './templates/not-found.tsx' }
        : {},
  },
};

export default config;
