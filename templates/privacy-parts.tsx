import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { privacyCopy } from '@/content/copy';
import {
  isPublicationDate,
  privacyUpdatedOn,
  type PrivacyBlock,
  type PrivacyCopy,
} from '@/content/privacy';
import { getMessages, type Locale } from '@/lib/i18n';
import { pageGraph } from '@/lib/jsonld';
import { parseInline, plainText } from '@/lib/privacy-inline';
import { pageMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/site';

// What the two privacy templates share: the metadata, the breadcrumbs and the text itself. Each template
// (`privacy-v5.tsx` for today's look, `privacy.tsx` for v7) only lays it out.

export function privacyMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'privacy',
    ...privacyCopy[locale].meta,
    siteName: messages.nav.brand,
    heading: privacyCopy[locale].title,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

export const privacyGraph = (locale: Locale) =>
  pageGraph({
    site: siteUrl(process.env),
    locale,
    page: 'privacy',
    home: getMessages(locale).nav.brand,
    answers: [],
  });

export function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((piece, i) => {
        switch (piece.k) {
          case 'b':
            return <strong key={i}>{piece.v}</strong>;
          case 'code':
            return <code key={i}>{piece.v}</code>;
          case 'a':
            return (
              <a key={i} href={piece.href} rel="noopener">
                {piece.v}
              </a>
            );
          default:
            return piece.v;
        }
      })}
    </>
  );
}

export function Blocks({ blocks }: { blocks: readonly PrivacyBlock[] }): ReactNode {
  return blocks.map((block, i) => {
    switch (block.t) {
      case 'h3':
        return (
          <h3 key={i}>
            <Inline text={block.text} />
          </h3>
        );
      case 'ul':
        return (
          <ul key={i}>
            {block.items.map((item) => (
              <li key={item}>
                <Inline text={item} />
              </li>
            ))}
          </ul>
        );
      default:
        return (
          <p key={i}>
            <Inline text={block.text} />
          </p>
        );
    }
  });
}

/**
 * "What can leave your Mac". Wide screens: a real table. Narrow ones: each row becomes a card, every cell
 * carrying the name of its column (`data-label`, shown by CSS). The roles keep the table semantics when
 * CSS turns the table elements into blocks.
 */
export function LeaveTable({
  leave: { head, rows },
  labelledBy,
  boxClass,
  tableClass,
}: {
  leave: PrivacyCopy['leave'];
  labelledBy: string;
  boxClass: string;
  tableClass: string;
}) {
  return (
    <div className={boxClass}>
      <table className={tableClass} role="table" aria-labelledby={labelledBy}>
        <thead role="rowgroup">
          <tr role="row">
            {head.map((cell) => (
              <th key={cell} role="columnheader" scope="col">
                <Inline text={cell} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row) => (
            <tr key={row[0]} role="row">
              {row.map((cell, i) => (
                <td key={head[i]} role="cell" data-label={plainText(head[i] ?? '')}>
                  <Inline text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * "Last updated: …". While `privacyUpdatedOn` is empty (or no real date) the line holds a visible
 * placeholder, marked `data-missing-date`: `scripts/postbuild.mjs` stops a production build that has it.
 */
export function Updated({ locale }: { locale: Locale }) {
  const { updated, datePlaceholder } = privacyCopy[locale];
  const [before, after] = updated.split('{date}');
  return (
    <>
      {before}
      {isPublicationDate(privacyUpdatedOn) ? (
        <time data-publication-date="" dateTime={privacyUpdatedOn}>
          {new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'pl-PL', {
            dateStyle: 'long',
            timeZone: 'UTC',
          }).format(new Date(`${privacyUpdatedOn}T00:00:00Z`))}
        </time>
      ) : (
        <span className="ph" data-missing-date="">
          {datePlaceholder}
        </span>
      )}
      {after}
    </>
  );
}
