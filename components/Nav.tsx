import type { Messages } from '@/content/messages';
import { otherLocale, type Locale } from '@/lib/i18n';

export function Nav({ locale, messages }: { locale: Locale; messages: Messages }) {
  const other = otherLocale(locale);
  return (
    <header className="nav">
      <div className="nav-bar">
        <a className="brand" href={`/${locale}/`}>
          {messages.nav.brand}
        </a>
        <div className="tools">
          <a className="ibtn" href={`/${other}/`} lang={other} hrefLang={other}>
            <span aria-hidden="true">{messages.nav.switchTo}</span>
            <span className="sr">{messages.nav.switchLabel}</span>
          </a>
          <a className="btn" href="#install">
            {messages.nav.download}
          </a>
        </div>
      </div>
    </header>
  );
}
