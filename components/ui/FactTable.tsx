import type { Locale } from '@/lib/i18n';
import { DataTable } from './DataTable';

/** `source` is the number of the entry in `FactSources` that states the value of `other`. */
export type ComparisonRow = { label: string; lintel: string; other: string; source: number };

const sourceId = (number: number) => `source-${number}`;

/** The number after what a page says about another app. It leads to the source in `FactSources`. */
export function SourceRef({ number, label }: { number: number; label: string }) {
  return (
    <a className="fact-ref" href={`#${sourceId(number)}`} aria-label={`${label} ${number}`}>
      {number}
    </a>
  );
}

/** Lintel next to another app. Every cell of the other app carries the number of its source (R9). */
export function FactTable({
  id,
  caption,
  columns,
  rows,
  sourceLabel,
}: {
  id: string;
  caption: string;
  columns: readonly [string, string, string];
  rows: readonly ComparisonRow[];
  sourceLabel: string;
}) {
  return (
    <DataTable
      id={id}
      caption={caption}
      columns={columns}
      rows={rows.map(({ label, lintel, other, source }) => [
        label,
        lintel,
        <>
          {other} <SourceRef number={source} label={sourceLabel} />
        </>,
      ])}
    />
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
