// Builds an indexable export, runs Lighthouse CI, and prints the representative runs.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { measure } from './size.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const { values } = parseArgs({
  options: { profile: { type: 'string' }, 'keep-live': { type: 'boolean' } },
});
const profiles = ['mobile', 'desktop'];
if (values.profile && !profiles.includes(values.profile)) {
  throw new Error('Expected --profile=mobile or --profile=desktop');
}

const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const liveEnv = { ...process.env, SITE_LIVE: '1' };
if (!liveEnv.CHROME_PATH && existsSync(mac)) liveEnv.CHROME_PATH = mac;

function run(args, env = liveEnv) {
  const result = spawnSync('pnpm', args, { cwd: root, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  return result.status === 0;
}

function report(profile, outputDir) {
  const manifest = JSON.parse(readFileSync(join(root, outputDir, 'manifest.json'), 'utf8'));
  const runsByUrl = new Map();
  console.log(`\n=== Lighthouse median runs (${profile}) ===`);
  for (const { url } of manifest) runsByUrl.set(url, (runsByUrl.get(url) ?? 0) + 1);
  for (const { url, jsonPath, isRepresentativeRun } of manifest) {
    if (!isRepresentativeRun) continue;
    const { categories, audits } = JSON.parse(readFileSync(jsonPath, 'utf8'));
    const cat = (id) => Math.round(categories[id].score * 100);
    const aud = (id) => audits[id].numericValue;
    console.log(
      `${new URL(url).pathname} perf ${cat('performance')} a11y ${cat('accessibility')} bp ${cat('best-practices')} seo ${cat('seo')} | LCP ${Math.round(aud('largest-contentful-paint'))} ms TBT ${Math.round(aud('total-blocking-time'))} ms CLS ${aud('cumulative-layout-shift').toFixed(3)} (${runsByUrl.get(url)} runs)`,
    );
  }
}

function audit(profile) {
  const config = `lighthouserc.${profile}.cjs`;
  const { collectionGroups, ci } = require(join(root, config));
  const lhci = (command, ...args) => run(['exec', 'lhci', command, `--config=${config}`, ...args]);

  if (!lhci('healthcheck', '--fatal')) return false;
  for (const [index, { url, numberOfRuns }] of collectionGroups.entries()) {
    const flags = [`--numberOfRuns=${numberOfRuns}`, ...url.map((value) => `--url=${value}`)];
    if (index > 0) flags.push('--additive');
    if (!lhci('collect', ...flags)) return false;
  }

  const passed = lhci('assert');
  const uploaded = lhci('upload');
  if (uploaded) report(profile, ci.upload.outputDir);
  return passed && uploaded;
}

let failed = false;
try {
  if (run(['build'])) {
    for (const profile of values.profile ? [values.profile] : profiles) {
      if (!audit(profile)) failed = true;
    }
  } else {
    failed = true;
  }
} finally {
  // Restore the preview export for local Playwright runs. CI uses disposable runners.
  if (!values['keep-live']) {
    const previewEnv = { ...process.env };
    delete previewEnv.SITE_LIVE;
    if (!run(['build'], previewEnv)) failed = true;
  }
}

if (!failed) {
  const size = await measure('en');
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  console.log(
    `size /en/: html ${kb(size.html)} gz, eager JS ${kb(size.eagerJs)} gz, eager CSS ${kb(size.eagerCss)} gz, lazy JS ${kb(size.lazyJs)} gz`,
  );
}
process.exitCode = failed ? 1 : 0;
