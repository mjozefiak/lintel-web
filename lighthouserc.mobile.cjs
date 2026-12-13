// Mobile uses Lighthouse's default simulated slow 4G and 4x CPU slowdown.
const { publishedPages } = require('./content/pages.ts');

const origin = 'http://127.0.0.1:4173';
const home = publishedPages.find(({ template }) => template === 'home');
const granola = publishedPages.find(({ id }) => id === 'vs-granola');
const pageUrl = (locale, slug) => `${origin}/${locale}/${slug ? `${slug}/` : ''}`;
const templates = new Map();
for (const page of publishedPages) {
  if (page.template !== 'home' && !templates.has(page.template)) {
    templates.set(page.template, page.path.en);
  }
}

// LHCI applies one run count per collect invocation. The runner combines these two batches
// before asserting, so median-run sees all the runs for each URL.
const collectionGroups = [
  {
    url: home ? ['en', 'pl'].map((locale) => pageUrl(locale, home.path[locale])) : [],
    numberOfRuns: 5,
  },
  {
    url: [
      ...Array.from(templates.values(), (slug) => pageUrl('en', slug)),
      ...(granola ? [pageUrl('pl', granola.path.pl)] : []),
    ],
    numberOfRuns: 3,
  },
].filter(({ url }) => url.length > 0);

module.exports = {
  collectionGroups,
  ci: {
    collect: {
      startServerCommand: 'node scripts/serve.mjs',
      startServerReadyPattern: 'serving out',
      settings: { chromeFlags: '--no-sandbox' },
    },
    // Step 0.11. Separate assertion sets let LHCI apply both severities to the same audit.
    assert: {
      assertMatrix: [
        {
          aggregationMethod: 'median-run',
          assertions: {
            'categories:performance': ['error', { minScore: 0.95 }],
            'categories:accessibility': ['error', { minScore: 1 }],
            'categories:best-practices': ['error', { minScore: 1 }],
            'categories:seo': ['error', { minScore: 1 }],
            'cumulative-layout-shift': ['error', { maxNumericValue: 0 }],
            'total-blocking-time': ['error', { maxNumericValue: 150 }],
            'largest-contentful-paint': ['error', { maxNumericValue: 1800 }],
          },
        },
        {
          aggregationMethod: 'median-run',
          assertions: {
            'categories:performance': ['warn', { minScore: 0.99 }],
            'largest-contentful-paint': ['warn', { maxNumericValue: 1500 }],
          },
        },
      ],
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/mobile' },
  },
};
