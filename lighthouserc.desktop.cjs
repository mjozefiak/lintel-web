// Desktop uses the same URLs and budgets with Lighthouse’s desktop preset.
const mobile = require('./lighthouserc.mobile.cjs');

module.exports = {
  ...mobile,
  ci: {
    ...mobile.ci,
    collect: {
      ...mobile.ci.collect,
      settings: { preset: 'desktop', chromeFlags: '--no-sandbox' },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/desktop' },
  },
};
