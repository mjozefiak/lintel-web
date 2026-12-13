// Lighthouse CI, mobile profile (Lighthouse default: simulated slow 4G, 4x CPU slowdown).
// The build must be a "live" build (SITE_LIVE=1) or the SEO audit fails on noindex.
const assertions = {
  'categories:performance': ['error', { minScore: 0.99, aggregationMethod: 'median-run' }],
  'categories:accessibility': ['error', { minScore: 1, aggregationMethod: 'median-run' }],
  'categories:best-practices': ['error', { minScore: 1, aggregationMethod: 'median-run' }],
  'categories:seo': ['error', { minScore: 1, aggregationMethod: 'median-run' }],
  'cumulative-layout-shift': ['error', { maxNumericValue: 0, aggregationMethod: 'median-run' }],
  // 50 ms holds on a fast Mac (median at most 4 ms) but not on GitHub's 2-vCPU runner (77 to 87 ms for
  // the same page), so the CI gate is 150 ms; the Performance score (at least 0.99) stays the main gate.
  'total-blocking-time': ['error', { maxNumericValue: 150, aggregationMethod: 'median-run' }],
  'largest-contentful-paint': ['error', { maxNumericValue: 1200, aggregationMethod: 'median-run' }],
};

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'node scripts/serve.mjs',
      startServerReadyPattern: 'serving out',
      url: [
        'http://127.0.0.1:4173/en/',
        'http://127.0.0.1:4173/pl/',
        'http://127.0.0.1:4173/en/legal/',
        'http://127.0.0.1:4173/pl/informacje-prawne/',
      ],
      numberOfRuns: 5,
      settings: { chromeFlags: '--no-sandbox' },
    },
    assert: { assertions },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/mobile' },
  },
};
