// Lighthouse mobile preset, N sequential runs, prints a table and the median. Usage: node tools/lh.mjs <url> <label> [runs]
import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path'; import url from 'url';
const DIR = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const LH = path.resolve(DIR, '../../../../node_modules/.pnpm/node_modules/.bin/lighthouse');
const [,, target, label, n = '3'] = process.argv;
const rows = [];
for (let i = 1; i <= +n; i++) {
  const out = `/tmp/lh-v7-${label}-${i}.json`;
  execFileSync(LH, [target, '--quiet', '--chrome-flags=--headless=new', '--output=json', `--output-path=${out}`], { env: { ...process.env, CHROME_PATH: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' }, stdio: 'ignore' });
  const r = JSON.parse(fs.readFileSync(out, 'utf8')); const a = r.audits, c = r.categories;
  rows.push({ run: i, perf: c.performance.score * 100, a11y: c.accessibility.score * 100, bp: c['best-practices'].score * 100, seo: c.seo.score * 100,
    fcp: Math.round(a['first-contentful-paint'].numericValue), lcp: Math.round(a['largest-contentful-paint'].numericValue), tbt: Math.round(a['total-blocking-time'].numericValue),
    cls: +a['cumulative-layout-shift'].numericValue.toFixed(4), si: Math.round(a['speed-index'].numericValue), tti: Math.round(a['interactive'].numericValue),
    mainThread: Math.round(a['mainthread-work-breakdown'].numericValue), bytes: a['total-byte-weight'].numericValue,
    nonComposited: (a['non-composited-animations']?.details?.items || []).length,
    lcpEl: (a['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node?.nodeLabel || '').slice(0, 40),
    failing: Object.entries(a).filter(([k, v]) => v.score !== null && v.score < 1 && ['binary', 'numeric'].includes(v.scoreDisplayMode)).map(([k]) => k).join(' ') });
}
const med = (k) => { const v = rows.map((r) => r[k]).sort((x, y) => x - y); return v[Math.floor(v.length / 2)]; };
const median = { run: 'median', ...Object.fromEntries(['perf', 'a11y', 'bp', 'seo', 'fcp', 'lcp', 'tbt', 'cls', 'si', 'tti', 'mainThread', 'bytes'].map((k) => [k, med(k)])) };
rows.push(median);
fs.writeFileSync(path.join(DIR, 'tools', `lh-${label}.json`), JSON.stringify(rows, null, 2));
console.table(rows);
