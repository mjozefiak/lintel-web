/**
 * The home page of the build: the old design here; a build with `NEXT_PUBLIC_SITE_DESIGN=v7` puts
 * `home.tsx` in its place at build time (`next.config.ts`, `vitest.config.ts`). A choice at run time would
 * ship the styles and scripts of both designs to production. Step 5.5 removes this file with the old design.
 */
export { homeRoute } from './home-v5';
