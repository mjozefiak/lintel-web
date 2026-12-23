/**
 * The page behind `app/global-not-found.tsx`: today's 404 here, and `./not-found` in a build with the v7
 * flag, where `next.config.ts` puts that file in the place of this one. A branch on `isV7` is not enough:
 * Next gathers the stylesheets of every module the 404 page imports, a branch that never runs included.
 * Delete this file and the alias at the launch (step 5.5).
 */
export { LegacyNotFound as default } from './not-found-legacy';
