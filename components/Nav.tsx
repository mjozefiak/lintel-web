import { LogoMark } from '@/components/icons';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ThemeControl } from '@/components/shell/ThemeControl';
import type { Messages } from '@/content/messages';
import type { PageId } from '@/content/pages';
import { isV7 } from '@/lib/design';
import { otherLocale, type Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

export function Nav({
  locale,
  messages,
  repoUrl,
  page = 'home',
}: {
  locale: Locale;
  messages: Messages;
  repoUrl: string;
  /** Pages other than the home page link their section anchors back to the home page. */
  page?: PageId;
}) {
  const { nav, a11y } = messages;
  const other = otherLocale(locale);
  const home = page === 'home' ? '' : pathFor(locale, 'home');
  return (
    <header className="nav" data-screen="land-nav" id="nav">
      <div className="wrap">
        <a className="brand" href={`${home}#top`} aria-label={nav.brand}>
          <LogoMark />
          <span className="brand-name">{nav.brand}</span>
        </a>
        <nav aria-label={a11y.primaryNav}>
          <ul>
            <li>
              <a href={`${home}#features`}>{nav.features}</a>
            </li>
            <li>
              <a href={`${home}#privacy`}>{nav.privacy}</a>
            </li>
            <li>
              <a href={`${home}#install`}>{nav.install}</a>
            </li>
            <li>
              <a href={`${home}#faq`}>{nav.faq}</a>
            </li>
          </ul>
        </nav>
        <div className="tools">
          <a className="btn ghost hide-s" href={repoUrl} rel="noopener">
            {nav.star}
          </a>
          <a
            className="ibtn"
            href={pathFor(other, page)}
            lang={other}
            hrefLang={other}
            aria-label={`${nav.switchTo}, ${nav.switchLabel}`}
          >
            {nav.switchTo}
          </a>
          {isV7 ? <ThemeControl locale={locale} /> : <ThemeToggle label={a11y.toggleTheme} />}
          <a className="btn nav-dl" href={`${home}#install`}>
            {nav.download}
          </a>
        </div>
      </div>
    </header>
  );
}
