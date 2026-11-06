import { LogoMark } from '@/components/icons';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { Messages } from '@/content/messages';
import { otherLocale, type Locale } from '@/lib/i18n';

export function Nav({
  locale,
  messages,
  repoUrl,
}: {
  locale: Locale;
  messages: Messages;
  repoUrl: string;
}) {
  const { nav, a11y } = messages;
  const other = otherLocale(locale);
  return (
    <header className="nav" data-screen="land-nav" id="nav">
      <div className="wrap">
        <a className="brand" href="#top" aria-label={nav.brand}>
          <LogoMark />
          <span className="brand-name">{nav.brand}</span>
        </a>
        <nav aria-label={a11y.primaryNav}>
          <ul>
            <li>
              <a href="#features">{nav.features}</a>
            </li>
            <li>
              <a href="#privacy">{nav.privacy}</a>
            </li>
            <li>
              <a href="#install">{nav.install}</a>
            </li>
            <li>
              <a href="#faq">{nav.faq}</a>
            </li>
          </ul>
        </nav>
        <div className="tools">
          <a className="btn ghost hide-s" href={repoUrl} rel="noopener">
            {nav.star}
          </a>
          <a
            className="ibtn"
            href={`/${other}/`}
            lang={other}
            hrefLang={other}
            aria-label={`${nav.switchTo}, ${nav.switchLabel}`}
          >
            {nav.switchTo}
          </a>
          <ThemeToggle label={a11y.toggleTheme} />
          <a className="btn nav-dl" href="#install">
            {nav.download}
          </a>
        </div>
      </div>
    </header>
  );
}
