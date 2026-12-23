import '@/styles/base.css';
import '@/styles/hum.css';
import '@/styles/not-found.css';
import { HumSvg } from '@/components/hum/HumSvg';
import { ThemeColorTags } from '@/components/shell/ThemeColorTags';
import { pageById, type PageId } from '@/content/pages';
import { BOOT_SCRIPT } from '@/lib/boot';
import { getMessages, type Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

/** Where a lost visitor can go (spec, "404"). A page that is not published yet is left out. */
const ways = ['home', 'download', 'vs'] as const satisfies readonly PageId[];

/** The ways out in one language. The home link says what it does; the others are named after their page. */
function Ways({ locale }: { locale: Locale }) {
  return (
    <ul className="nf-ways">
      {ways
        .filter((id) => pageById(id).published)
        .map((id) => (
          <li key={id}>
            <a href={pathFor(locale, id)}>
              {id === 'home' ? getMessages(locale).notFound.home : pageById(id).label[locale]}
            </a>
          </li>
        ))}
    </ul>
  );
}

/**
 * The 404 page of the v7 look. Cloudflare Pages serves one root `404.html` for every unknown address and
 * cannot tell the locale, so the page speaks both languages. It has the head script, so a stored theme
 * applies here too, but no header, no footer and no controls. Hum is a still picture in its error pose
 * (`HumSvg` without the engine), so the page needs no motion control. It stands above the title by CSS
 * `order` and after it in the HTML (`docs/brand/hum/HUM.md`).
 */
export default function NotFound() {
  const en = getMessages('en').notFound;
  const pl = getMessages('pl').notFound;
  return (
    <html lang="en" suppressHydrationWarning>
      {/* This is the document of the 404 page (`app/global-not-found.tsx`), not a page of `pages/`. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <ThemeColorTags />
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body>
        <main id="main" className="nf wrap">
          <h1>{en.title}</h1>
          <div className="nf-hum" aria-hidden="true">
            <HumSvg state="error" size={120} />
          </div>
          <p>{en.text}</p>
          <Ways locale="en" />
          <div className="nf-other" lang="pl">
            <h2>{pl.title}</h2>
            <p>{pl.text}</p>
            <Ways locale="pl" />
          </div>
        </main>
      </body>
    </html>
  );
}
