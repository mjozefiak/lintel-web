import type { FullConfig } from '@playwright/test';

/**
 * A local run reuses a server that is already listening. One started without `E2E_FIXTURES=1` answers
 * 404 for the test pages, so say that here instead of failing test by test.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  // A deployed preview (the `csp` job, E2E_BASE_URL) has no test pages: postbuild moves them out of
  // the export before it is uploaded, so the check below cannot hold there.
  if (process.env.E2E_BASE_URL) return;
  const url = new URL('/en/fixtures/', config.projects[0]?.use.baseURL);
  const { status } = await fetch(url);
  if (status !== 200)
    throw new Error(
      `${url.href} answered ${status}. Either the server on that port was started without ` +
        'E2E_FIXTURES=1 (stop it, Playwright starts its own), or the build is old (run `pnpm build`).',
    );
}
