import { shellText } from '@/content/nav';
import type { PageId } from '@/content/pages';
import { locales, otherLocale, type Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

/** A real link to the same page in the other language. The language of this page is underlined. */
export function LanguageLink({ locale, page }: { locale: Locale; page: PageId }) {
  const other = otherLocale(locale);
  const [first, second] = locales.map((code) => (
    <span key={code} className={code === locale ? 'lang-on' : undefined}>
      {code.toUpperCase()}
    </span>
  ));
  return (
    <a className="lang" href={pathFor(other, page)} hrefLang={other} lang={other}>
      {first}{' '}
      <span className="lang-bar" aria-hidden="true">
        |
      </span>{' '}
      {second}
      <span className="sr" lang={locale}>
        {shellText.langHint[locale]}
      </span>
    </a>
  );
}
