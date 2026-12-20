import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locale } from '@/lib/i18n';

// The catalogue stylesheets (`styles/logos.css`, `styles/catalog.css`) are not imported by the test page:
// Next would emit them as a chunk in `out/_next/`, which is deployed, and no published page may carry
// catalogue names (seo.spec.ts). Each locale serves them as a file below its own fixture route instead
// (`app/<locale>/fixtures/logos/logos.css/route.ts`), which postbuild moves to `.next/fixtures/` with
// the page. This file imports no CSS, so a route handler can use it.
export const logosStylesheet = (locale: Locale) => `/${locale}/fixtures/logos/logos.css`;

export function logosCss() {
  const css = ['logos', 'catalog'].map((name) =>
    readFileSync(join(process.cwd(), 'styles', `${name}.css`), 'utf8'),
  );
  return new Response(css.join('\n'), { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
}
