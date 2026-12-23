import { getFact } from '@/content/facts';
import type { Locale } from '@/lib/i18n';

/** `demo.facts` in `content/<locale>/launcher.ts`: what each number is about. */
export type LauncherFactsCopy = Readonly<{
  title: string;
  open: string;
  search: string;
  memory: string;
  /** `{date}` comes from the facts. */
  measured: string;
}>;

const rows = [
  ['open', 'panel-open'],
  ['search', 'file-search'],
  ['memory', 'memory'],
] as const;

/** The three measured numbers with their date. Every number and the date come from `content/facts.ts`. */
export function LauncherFacts({ locale, copy }: { locale: Locale; copy: LauncherFactsCopy }) {
  const measured = rows.map(([key, id]) => ({ key, fact: getFact(id) }));
  // One date stands under all three, so they have to be measured together.
  const [date, ...others] = [...new Set(measured.map(({ fact }) => fact.measuredOn))];
  if (!date || others.length)
    throw new Error('The launcher facts have different measurement dates');
  const day = new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'pl-PL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(date));
  return (
    <div className="launch-facts">
      <p className="launch-facts-title" id="launch-facts-title">
        {copy.title}
      </p>
      <ul aria-labelledby="launch-facts-title">
        {measured.map(({ key, fact }) => (
          <li key={key}>
            <b>
              {fact.value} <small>{fact.unit}</small>
            </b>
            <span>{copy[key]}</span>
          </li>
        ))}
      </ul>
      <p className="launch-measured">{copy.measured.replace('{date}', day)}</p>
    </div>
  );
}
