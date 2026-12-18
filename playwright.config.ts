import { defineConfig, devices } from '@playwright/test';
import { currentCommit, siteEvidenceReport } from './scripts/lib/site-evidence.mjs';
import { e2eTestDir, e2eTestMatch } from './scripts/lib/site-test-paths.mjs';

const port = 4173;
// Set by the `csp` job of preview.yml to test a deployed preview; otherwise the tests serve `out/`.
const deployed = process.env.E2E_BASE_URL;
const baseURL = deployed || `http://127.0.0.1:${port}`;
// WebKit and Firefox run a focused subset (layout and the demos); `pnpm test:e2e:engines` turns them on.
const engines = process.env.PW_ENGINES === 'all';
const focused = /(layout|demos)\.spec\.ts/;

export default defineConfig({
  testDir: e2eTestDir,
  testMatch: e2eTestMatch,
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
