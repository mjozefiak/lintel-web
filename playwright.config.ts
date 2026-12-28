import { readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';
import { currentCommit, siteEvidenceReport } from './scripts/lib/site-evidence.mjs';
import { e2eTestDir, e2eTestMatch } from './scripts/lib/site-test-paths.mjs';

// `E2E_PORT` is for a machine where something else already holds 4173; CI never sets it.
const port = Number(process.env.E2E_PORT ?? 4173);
// Set by the `csp` job of preview.yml to test a deployed preview; otherwise the tests serve `out/`.
const deployed = process.env.E2E_BASE_URL;
const baseURL = deployed || `http://127.0.0.1:${port}`;
// WebKit and Firefox run a focused subset (layout, header, demos, the sound band, Hum's journey, the logos, 404, About and every feature demo); `pnpm test:e2e:engines` turns them on.
const engines = process.env.PW_ENGINES === 'all';

/**
 * Which look the export under test has (lib/design.ts), read from the server HTML of `out/`, because
 * that is what the tests see: the legacy look is dark from the server on (`data-theme="dark"` on <html>),
 * v7 follows the system and has no `data-theme` there. A deployed preview is built with v7.
 *
 * A v7 export runs every spec but those of the legacy look alone. A legacy export runs those and the specs
 * that do not depend on the theme (`smoke`, `a11y`, `demos`, `seo`, `nojs`, `privacy`), so a plain `pnpm build` followed by
 * `pnpm test:e2e` checks what production serves. `E2E_DESIGN` names the look that the job built; when
 * the export has the other one the run stops instead of testing the wrong suite (a default build that
 * turned v7 by mistake would otherwise pass as a v7 build).
 */
function builtDesign(): 'legacy' | 'v7' {
  if (deployed) return 'v7';
  let html: string;
  try {
    html = readFileSync('out/en/index.html', 'utf8');
  } catch {
    throw new Error('out/en/index.html is missing: run `pnpm build` before the e2e tests.');
  }
  const root = /<html\b[^>]*>/.exec(html)?.[0] ?? '';
  const found = /\sdata-theme="dark"/.test(root) ? 'legacy' : 'v7';
  const expected = process.env.E2E_DESIGN;
  if (expected && expected !== found)
    throw new Error(
      `E2E_DESIGN=${expected}, but out/ is a ${found} build (${root}). Build again with ` +
        `${expected === 'v7' ? 'NEXT_PUBLIC_SITE_DESIGN=v7' : 'NEXT_PUBLIC_SITE_DESIGN unset'}.`,
    );
  return found;
}
const design = builtDesign();
// The specs import the page registry, which lists the pages of the look this variable names (D1). Take it
// from the export, so they test the pages that are there. The test workers inherit it.
process.env.NEXT_PUBLIC_SITE_DESIGN = design === 'v7' ? 'v7' : '';
// The specs of the legacy look alone: its document, and the old home page with its demos (step 2.7 gave v7
// a home of its own, `home.spec.ts`).
const legacyOnly = /(legacy|old-home|demos|field)\.spec\.ts/;
const legacySuite = /(legacy|old-home|demos|field|smoke|a11y|seo|nojs|privacy)\.spec\.ts/;
const focused =
  design === 'legacy'
    ? legacySuite
    : /(layout|header|home|band|journey|logos|not-found|about|demo-[\w-]+)\.spec\.ts/;

export default defineConfig({
  testDir: e2eTestDir,
  ...(design === 'legacy'
    ? { testMatch: legacySuite }
    : { testMatch: e2eTestMatch, testIgnore: legacyOnly }),
  globalSetup: './tests/e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  metadata: { commit: currentCommit() ?? '' },
  reporter: [
    ...(process.env.CI
      ? ([['github'], ['html', { open: 'never' }]] as const)
      : ([['list']] as const)),
    ['json', { outputFile: siteEvidenceReport }],
  ],
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: deployed
    ? undefined
    : {
        command: 'node scripts/serve.mjs',
        url: `${baseURL}/en/`,
        reuseExistingServer: !process.env.CI,
        env: { PORT: String(port), E2E_FIXTURES: '1' },
      },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    ...(engines
      ? [
          { name: 'webkit', use: { ...devices['Desktop Safari'] }, testMatch: focused },
          { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testMatch: focused },
          { name: 'webkit-mobile', use: { ...devices['iPhone 14'] }, testMatch: focused },
        ]
      : []),
  ],
});
