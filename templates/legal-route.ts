/**
 * The legal page of the build: the old design here; a build with `NEXT_PUBLIC_SITE_DESIGN=v7` puts
 * `legal.tsx` in its place at build time (`next.config.ts`), as it does with the home page
 * (`home-route.ts` says why). Step 5.5 removes this file with the old design.
 */
export { legalRoute } from './legal-v5';
