import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  experimental: { globalNotFound: true },
  turbopack: {
    // Modules that a v7 build swaps, so production ships nothing of the new look: the 404 page (step 3.4,
    // `templates/not-found-page.ts` says why), the home page (step 2.7, `templates/home-route.ts`) and the
    // legal page (step 3.8, `templates/legal-route.ts`).
    resolveAlias:
      process.env.NEXT_PUBLIC_SITE_DESIGN === 'v7'
        ? {
            '@/templates/not-found-page': './templates/not-found.tsx',
            '@/templates/home-route': './templates/home.tsx',
            '@/templates/legal-route': './templates/legal.tsx',
          }
        : {},
  },
};

export default config;
