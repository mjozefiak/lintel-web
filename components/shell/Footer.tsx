import type { ReactNode } from 'react';
import { Soon } from '@/components/ui/Soon';
import { brandClaims, footer, shellText } from '@/content/nav';
import type { PageId } from '@/content/pages';
import type { Locale } from '@/lib/i18n';
import { navItem, visibleFooter } from '@/lib/nav';
import { pendingClaims } from '@/lib/soon';
import { Brand } from './Brand';
import { Corner, TopLink } from './Corner';
import { LanguageLink } from './LanguageLink';
import { MotionControl } from './MotionControl';
import { ThemeControl } from './ThemeControl';

/**
 * The footer of every v7 page, the last element before `Boot`. Needs `styles/shell.css`. It links every
 * published page, so each can be reached without JavaScript (R16), and holds the only motion control of the
 * page. `columns` is for the test page, which shows them all. `cornerSeat` is Hum, for a page that has no
 * other seat for it (`CornerHum` in `components/hum/Seat.tsx`). `journey` is for a page where Hum travels
 * (`journey.ts`): the back-to-top button then waits for him in the corner (`Corner.tsx`).
 */
export function Footer({
  locale,
  page,
  columns = visibleFooter(),
  cornerSeat,
  journey,
}: {
  locale: Locale;
  page: PageId;
  columns?: typeof footer;
  cornerSeat?: ReactNode;
  journey?: boolean;
}) {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand">
            <Brand locale={locale} />
            <p>{shellText.fbrand[locale]}</p>
            <Soon
              locale={locale}
              claims={pendingClaims(brandClaims)}
              about={shellText.soonFollowUps[locale]}
            />
          </div>
          <nav className="foot-map" aria-label={shellText.footNav[locale]}>
            {columns.map(({ id, title, items }) => (
              <div key={id}>
                <h2 id={`foot-${id}`}>{title[locale]}</h2>
                <ul aria-labelledby={`foot-${id}`}>
                  {items.map((item) => {
                    const { label, href } = navItem(locale, item);
                    return (
                      <li key={item}>
                        <a href={href} aria-current={item === page ? 'page' : undefined}>
                          {label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="foot-end">
          <span>
            {shellText.copyright[locale].replace('{year}', String(new Date().getFullYear()))}
          </span>
          <span>{shellText.fnote[locale]}</span>
          <TopLink>{shellText.toTop[locale]}</TopLink>
          <div className="foot-tools">
            <MotionControl locale={locale} />
            <ThemeControl locale={locale} variant="group" />
            <LanguageLink locale={locale} page={page} />
          </div>
        </div>
        {/* Plain text: the attribution that the licence of the llama.cpp logo asks for, and the marks (R24). */}
        <div className="foot-credits">
          <p>{shellText.credLlama[locale]}</p>
          <p>{shellText.credMarks[locale]}</p>
        </div>
      </div>
      <Corner label={shellText.toTop[locale]} seat={cornerSeat} gated={journey} />
    </footer>
  );
}
