// Builds a live (indexable) export, runs Lighthouse CI for mobile and desktop and prints the medians.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { measure } from './size.mjs';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const env = { ...process.env, SITE_LIVE: '1' };
if (!env.CHROME_PATH && existsSync(mac)) env.CHROME_PATH = mac;

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: 'inherit' });
  return result.status ?? 1;
}

if (run('pnpm', ['build']) !== 0) process.exit(1);

let failed = false;
for (const profile of ['mobile', 'desktop']) {
  const status = run('pnpm', ['exec', 'lhci', 'autorun', `--config=lighthouserc.${profile}.cjs`]);
  if (status !== 0) failed = true;
}

// Leave out/ as a normal (noindex) export so a following `pnpm test:e2e` still sees the preview build.
const clean = { ...process.env };
delete clean.SITE_LIVE;
spawnSync('pnpm', ['build'], { cwd: root, env: clean, stdio: 'ignore' });

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

console.log('\n=== Lighthouse medians (5 runs) ===');
for (const profile of ['mobile', 'desktop']) {
  const dir = join(root, '.lighthouseci', profile);
  if (!existsSync(join(dir, 'manifest.json'))) continue;
  const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
  const byUrl = new Map();
  for (const entry of manifest) {
    const lhr = JSON.parse(readFileSync(entry.jsonPath, 'utf8'));
    const list = byUrl.get(entry.url) ?? [];
    list.push(lhr);
    byUrl.set(entry.url, list);
  }
  for (const [url, runs] of byUrl) {
    const cat = (id) => Math.round(median(runs.map((r) => r.categories[id].score * 100)));
    const aud = (id) => median(runs.map((r) => r.audits[id].numericValue));
    console.log(
      `${profile.padEnd(7)} ${new URL(url).pathname} perf ${cat('performance')} a11y ${cat('accessibility')} bp ${cat('best-practices')} seo ${cat('seo')} | LCP ${Math.round(aud('largest-contentful-paint'))} ms TBT ${Math.round(aud('total-blocking-time'))} ms CLS ${aud('cumulative-layout-shift').toFixed(3)} (${runs.length} runs)`,
    );
  }
}
const size = await measure('en');
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(
  `size /en/: html ${kb(size.html)} gz, eager JS ${kb(size.eagerJs)} gz, eager CSS ${kb(size.eagerCss)} gz, lazy JS ${kb(size.lazyJs)} gz`,
);
process.exit(failed ? 1 : 0);
