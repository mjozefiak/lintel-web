/**
 * Which look this build has: the one place that decides.
 *
 * - `legacy`, the default: the look that production has today. A dark page (`data-theme="dark"` on
 *   <html>), one `theme-color` tag, `color-scheme: dark`, the old two-state `ThemeToggle`, and a 404 page
 *   that is dark and has no script.
 * - `v7`: the redesign. The page follows the system theme, with the system, light and dark control
 *   (step 1.1), two `theme-color` tags, and everything the later steps add.
 *
 * `NEXT_PUBLIC_SITE_DESIGN=v7` at build time turns v7 on. Anything else, or nothing, is legacy, so a build
 * that forgets the variable stays on today's look. `deploy.yml` never sets it; `preview.yml` and the test
 * jobs of `ci.yml` do. It is not `SITE_LIVE`, which only says whether search engines may index the site.
 *
 * Next replaces `process.env.NEXT_PUBLIC_SITE_DESIGN` only when it is written out in full, so the read
 * below stays literal. Remove the flag, `designOf`, `components/ThemeToggle.tsx`, the legacy branches and
 * `tests/e2e/legacy.spec.ts` when the redesign launches (step 5.5).
 */
export type Design = 'legacy' | 'v7';

/** `v7` exactly (not `V7`, not an empty string) gives v7. */
export function designOf(value: string | undefined): Design {
  return value === 'v7' ? 'v7' : 'legacy';
}

export const design: Design = designOf(process.env.NEXT_PUBLIC_SITE_DESIGN);
export const isV7: boolean = design === 'v7';
