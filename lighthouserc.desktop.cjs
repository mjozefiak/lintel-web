// Lighthouse CI, desktop profile. Same assertions, tighter timing budgets are tracked in ADR 0001.
const mobile = require('./lighthouserc.mobile.cjs');

module.exports = {
  ci: {
    ...mobile.ci,
    collect: {
      ...mobile.ci.collect,
      settings: { preset: 'desktop', chromeFlags: '--no-sandbox' },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/desktop' },
  },
};
