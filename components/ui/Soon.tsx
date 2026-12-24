import { shellText } from '@/content/nav';
import type { Answer } from '@/content/copy';
import type { Locale } from '@/lib/i18n';
import { pendingClaims } from '@/lib/soon';

/**
 * "Coming soon", for what no release has yet. It shows only while one of `claims` (ids from `lib/soon.ts`)
 * has `notInRelease`, so the data decides and no page does. `about` names the unreleased part where the
 * text around it has released things too.
 */
export function Soon({
  locale,
  claims,
  about,
}: {
  locale: Locale;
  claims: readonly string[];
  about?: string;
}) {
  if (!claims.length) return null;
  const word = shellText.soon[locale];
  return (
    <span className="soon" data-soon={claims.join(' ')}>
      {about ? `${about}: ${word.toLocaleLowerCase(locale)}` : word}
    </span>
  );
}

/** The answers of a page for `Faq`, each with the sign under it when it needs one. */
export const withSoon = (locale: Locale, answers: readonly Answer[]) =>
  answers.map(({ question, answer, claims }) => ({
    question,
    answer,
    note: <Soon locale={locale} claims={pendingClaims(claims)} />,
  }));
