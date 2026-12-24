import { shellText } from '@/content/nav';
import { getMessages, type Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

/** The mark of the logo, alone. */
export function BrandMark() {
  return (
    <svg viewBox="0 0 256 256" width="26" height="26" aria-hidden="true" focusable="false">
      <path d="M99.01 19.82A112 112 0 1 1 19.82 99.01L64.25 110.92A66 66 0 1 0 110.92 64.25Z" />
      <circle className="brand-dot" cx="128" cy="128" r="34" />
    </svg>
  );
}

/** The logo, which leads home. */
export function Brand({ locale }: { locale: Locale }) {
  return (
    <a className="brand" href={pathFor(locale, 'home')} aria-label={shellText.home[locale]}>
      <BrandMark />
      <span className="brand-name">{getMessages(locale).nav.brand}</span>
    </a>
  );
}
