// Mobile Lighthouse (default mobile emulation + simulated throttling), 3 runs per embed page, median.
// Needs `node tools/serve.mjs 4710` running. node tools/lighthouse.mjs [runs]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, mkdtempSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = join(ROOT, '../../..');
const pnpm = join(REPO, 'node_modules/.pnpm');
const LH = join(pnpm, readdirSync(pnpm).find((d) => d.startsWith('lighthouse@')), 'node_modules/lighthouse/cli/index.js');
const RUNS = +(process.argv[2] || 3);
const tmp = mkdtempSync(join(tmpdir(), 'mx-lh-'));
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const out = { date: new Date().toISOString(), lighthouse: LH.match(/lighthouse@([\d.]+)/)[1], preset: 'mobile (default), simulated throttling', runs: RUNS, pages: {} };
for (const k of ['hum', 'mochi', 'notch', 'porter']) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    const f = join(tmp, `${k}-${i}.json`);
    execFileSync('node', [LH, `http://localhost:4710/embed/${k}.html`, '--output=json', `--output-path=${f}`, '--quiet', '--chrome-flags=--headless=new'], { stdio: 'inherit' });
    const r = JSON.parse(readFileSync(f, 'utf8'));
    const s = (c) => Math.round(r.categories[c].score * 100);
    runs.push({ perf: s('performance'), a11y: s('accessibility'), bp: s('best-practices'), seo: s('seo'),
      lcp: Math.round(r.audits['largest-contentful-paint'].numericValue), tbt: Math.round(r.audits['total-blocking-time'].numericValue),
      cls: r.audits['cumulative-layout-shift'].numericValue, bytes: r.audits['total-byte-weight'].numericValue });
    console.log(k, i, JSON.stringify(runs.at(-1)));
  }
  const pick = (key) => med(runs.map((r) => r[key]));
  out.pages[k] = { median: { perf: pick('perf'), a11y: pick('a11y'), bp: pick('bp'), seo: pick('seo'), lcp: pick('lcp'), tbt: pick('tbt'), cls: pick('cls'), bytes: pick('bytes') }, runs };
}
writeFileSync(join(ROOT, 'media/lighthouse.json'), JSON.stringify(out, null, 2) + '\n');
console.table(Object.fromEntries(Object.entries(out.pages).map(([k, v]) => [k, v.median])));
