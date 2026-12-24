import type { Locale } from '@/lib/i18n';
const sourceId = (number: number) => `source-${number}`;

/** The number after what a page says about another app. It leads to the source in `FactSources`. */
export function SourceRef({ number, label }: { number: number; label: string }) {
  return (
    <a className="fact-ref" href={`#${sourceId(number)}`} aria-label={`${label} ${number}`}>
      {number}
    </a>
  );
}

export const factDay = (locale: Locale, day: string) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'pl-PL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(day));

/** The source addresses of a page, numbered, each with the day it was read (R9). */
export function FactSources({
  locale,
  sources,
  checked,
  labelledBy,
}: {
  locale: Locale;
  sources: readonly { url: string; checkedOn: string }[];
  /** The word before the date, such as "checked". */
  checked: string;
  labelledBy: string;
}) {
  return (
    <ol className="fact-sources" aria-labelledby={labelledBy}>
      {sources.map(({ url, checkedOn }, i) => (
        <li key={url} id={sourceId(i + 1)}>
          <a href={url}>{url.replace(/^https:\/\/(www\.)?/, '')}</a>
          <span>
            {checked} <time dateTime={checkedOn}>{factDay(locale, checkedOn)}</time>
          </span>
        </li>
      ))}
    </ol>
  );
}
