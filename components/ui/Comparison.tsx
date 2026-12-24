import { BrandMark } from '@/components/shell/Brand';
import { SourceRef } from '@/components/ui/FactSources';
import { CheckIcon, DashIcon } from '@/components/ui/icons';
import { Soon } from '@/components/ui/Soon';
import { markWords, type CompareRow, type Comparison, type Side } from '@/content/compare-matrix';
import type { Locale } from '@/lib/i18n';

/** The names of the two apps, and the number of the source behind each fact about the other one. */
export type Sides = {
  locale: Locale;
  us: string;
  them: string;
  /** The word before the number of a source, for a screen reader. */
  sourceLabel: string;
  numberOf: (url: string) => number;
};

/** The addresses behind the other app's answers, numbered as the reader meets them: cards, then table. */
export function sourcesOf(rows: readonly CompareRow[]) {
  const sources: { url: string; checkedOn: string }[] = [];
  for (const { url, checkedOn } of rows.flatMap(({ other }) => other.sources)) {
    const source = sources.find((candidate) => candidate.url === url);
    if (!source) sources.push({ url, checkedOn });
    // The oldest reading of a page is the one the reader can rely on.
    else if (checkedOn < source.checkedOn) source.checkedOn = checkedOn;
  }
  return sources;
}

/**
 * The sign of an answer, the same in the cards and in the table: a full disc with a tick, a ring with a dash,
 * the word "partly", or the "Coming soon" sign. A state is never a colour alone, and the picture ones say
 * their word to a screen reader.
 */
function Sign({ locale, side, claim }: { locale: Locale; side: Side; claim?: string }) {
  const { mark } = side;
  if (mark === 'soon') return <Soon locale={locale} claims={claim ? [claim] : []} />;
  const word = markWords[mark][locale];
  if (mark === 'partly') return <span className="vs-word">{word}</span>;
  return (
    <span className="vs-mark">
      {mark === 'yes' ? <CheckIcon /> : <DashIcon />}
      <span className="sr">{word}</span>
    </span>
  );
}

/** The numbers of the sources behind one answer. */
function Refs({
  sources,
  numberOf,
  label,
}: {
  sources: CompareRow['other']['sources'];
  numberOf: Sides['numberOf'];
  label: string;
}) {
  // In the order of the list at the foot of the page, so two never read as "2 1".
  return sources
    .map(({ url }) => numberOf(url))
    .sort((a, b) => a - b)
    .map((number) => <SourceRef key={number} number={number} label={label} />);
}

/** A name of more letters than this leaves no room in half a card for a source number beside it. */
const longName = 7;

/** The biggest differences, one card each, both answers side by side. */
export function CompareCards({
  rows,
  labelledBy,
  locale,
  us,
  them,
  sourceLabel,
  numberOf,
}: Sides & { rows: Comparison['highlights']; labelledBy: string }) {
  return (
    <ul className="vs-cards" data-count={rows.length} aria-labelledby={labelledBy}>
      {rows.map(({ id, label, lintel, other }) => (
        <li key={id} className="vs-card" data-row={id}>
          <h3 id={`card-${id}`}>{label[locale]}</h3>
          <ul aria-labelledby={`card-${id}`}>
            {[
              { who: 'lintel', name: us, side: lintel, claim: lintel.claim, sources: undefined },
              { who: 'other', name: them, side: other, claim: undefined, sources: other.sources },
            ].map(({ who, name, side, claim, sources }) => (
              <li
                key={who}
                data-who={who}
                data-mark={side.mark}
                data-long={sources && name.length > longName ? '' : undefined}
              >
                {/* The spaces keep the words apart where the page is read as text. */}
                <span className="vs-name">{name}</span>{' '}
                <Sign locale={locale} side={side} claim={claim} />{' '}
                {side.note ? <span className="vs-note">{side.note[locale]}</span> : null}
                {/* Last, so a screen reader hears the answer first; the sheet puts it beside the name. */}
                {sources ? (
                  <span className="vs-refs">
                    <Refs sources={sources} numberOf={numberOf} label={sourceLabel} />
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/**
 * The rest of the rows in one table. Lintel's column is one raised card behind the cells, so the columns have
 * fixed shares of the width (`styles/vs.css`). The column heads stay in view.
 */
export function CompareTable({
  groups,
  topic,
  labelledBy,
  describedBy,
  locale,
  us,
  them,
  sourceLabel,
  numberOf,
}: Sides & {
  groups: Comparison['groups'];
  /** The head of the first column, for a screen reader. */
  topic: string;
  labelledBy: string;
  describedBy: string;
}) {
  return (
    <div className="vs-table">
      <div className="vs-raised" aria-hidden="true" />
      <table aria-labelledby={labelledBy} aria-describedby={describedBy}>
        <colgroup>
          <col className="vs-col-topic" />
          <col className="vs-col-side" />
          <col className="vs-col-side" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr">{topic}</span>
            </th>
            <th scope="col" data-who="lintel">
              <span className="vs-app">
                <BrandMark />
                {us}
              </span>
            </th>
            <th scope="col" data-who="other">
              <span className="vs-app">{them}</span>
            </th>
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.id}>
            <tr className="vs-group">
              <th id={`group-${group.id}`} scope="rowgroup" colSpan={3}>
                <span>{group.title[locale]}</span>
              </th>
            </tr>
            {group.rows.map(({ id, label, lintel, other }) => (
              <tr key={id} data-row={id}>
                <th scope="row">{label[locale]}</th>
                <td data-who="lintel" data-mark={lintel.mark}>
                  {/* The spaces keep the words apart where the page is read as text. */}
                  <span className="vs-answer">
                    <Sign locale={locale} side={lintel} claim={lintel.claim} />{' '}
                    {lintel.note ? <span className="vs-note">{lintel.note[locale]}</span> : null}
                  </span>
                </td>
                <td data-who="other" data-mark={other.mark}>
                  {/* The number follows what is read last: the note, or the sign when there is no note. */}
                  <span className="vs-answer">
                    <span className="vs-line">
                      <Sign locale={locale} side={other} />
                      {other.note ? null : (
                        <span className="vs-hang">
                          <Refs sources={other.sources} numberOf={numberOf} label={sourceLabel} />
                        </span>
                      )}
                    </span>{' '}
                    {other.note ? (
                      <span className="vs-note">
                        {other.note[locale]}
                        <Refs sources={other.sources} numberOf={numberOf} label={sourceLabel} />
                      </span>
                    ) : null}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
