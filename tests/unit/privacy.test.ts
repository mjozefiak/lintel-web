import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { claims, productClaims } from '@/content/claims';
import { privacyCopy } from '@/content/copy';
import {
  isPublicationDate,
  privacyUpdatedOn,
  publicationDateProblem,
  type PrivacyCopy,
} from '@/content/privacy';
import { fromSnapshot } from '@/lib/release';
import { parseInline, plainText } from '@/lib/privacy-inline';
import { locales, type Locale } from '@/lib/i18n';
import { nothingLeaves } from '../support/copy-rules';
import { exportCopyIssues } from '../support/site-copy';

vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => fromSnapshot() };
});
afterEach(() => {
  vi.doUnmock('@/content/privacy');
  vi.resetModules();
});

const strings = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : value && typeof value === 'object'
      ? Object.values(value).flatMap(strings)
      : [];
const everyString = (locale: Locale) => strings(privacyCopy[locale]);
const linksOf = (locale: Locale) =>
  everyString(locale)
    .flatMap((text) => parseInline(text))
    .flatMap((piece) => (piece.k === 'a' ? [piece.href] : []));
const rows = privacyCopy.en.leave.rows.length;
const rowClaim = (row: number) =>
  claims.filter(({ keys }) => keys.includes(`pages.privacy.leave.rows.${row}`));

describe('the privacy policy text (LIN-117)', () => {
  it('has the same shape in English and Polish', () => {
    const shape = (copy: PrivacyCopy) => {
      const kinds = (blocks: PrivacyCopy['stays']['blocks']) =>
        blocks.map((block) => (block.t === 'ul' ? `ul${block.items.length}` : block.t));
      return {
        intro: copy.intro.length,
        facts: copy.facts.length,
        stays: kinds(copy.stays.blocks),
        leave: kinds(copy.leave.blocks),
        rest: copy.rest.map(({ blocks }) => kinds(blocks)),
      };
    };
    expect(shape(privacyCopy.pl)).toEqual(shape(privacyCopy.en));
  });

  it('holds no bracketed field: the date has one place of its own', () => {
    for (const locale of locales) {
      const { datePlaceholder, ...copy } = privacyCopy[locale];
      expect(datePlaceholder).toMatch(/^\[.+\]$/);
      expect(copy.updated.split('{date}')).toHaveLength(2);
      for (const text of strings(copy))
        expect(text.replace(/\[[^\]]*\]\([^)]*\)/g, ''), `${locale}: ${text}`).not.toMatch(/\[/);
      expect(
        strings(copy)
          .join('\n')
          .match(/contact@lintelapp\.com/g),
        locale,
      ).toHaveLength(5);
    }
  });

  it('never promises that nothing leaves the Mac, and keeps editorial marks out', () => {
    for (const locale of locales)
      for (const text of everyString(locale)) {
        expect(nothingLeaves(plainText(text), locale), text).toEqual([]);
        expect(text).not.toMatch(/\b[PNGD]\d{2}\b|Proposed policy|Proponowane zobowiązanie/);
      }
  });

  it('says nothing about email drafts, which no released version creates (owner, 2026-12-19)', () => {
    for (const locale of locales)
      expect(everyString(locale).join('\n'), locale).not.toMatch(
        /email draft|webmail|mail service|szkic|before you press Send|zanim klikniesz Wyślij/i,
      );
  });

  it('states the Google commitment once per language', () => {
    for (const locale of locales) {
      const found = everyString(locale).filter((text) =>
        text.includes('Google API Services User Data Policy'),
      );
      expect(found, locale).toHaveLength(1);
      expect(plainText(found[0]!), locale).toMatch(/Limited Use/);
    }
  });

  it('links only to the three addresses of the text, all https', () => {
    for (const locale of locales)
      expect([...new Set(linksOf(locale))].sort(), locale).toEqual([
        'https://developers.google.com/terms/api-services-user-data-policy',
        'https://lintelapp.com/.well-known/security.txt',
        'https://myaccount.google.com/permissions',
      ]);
  });
});

describe('the "what can leave your Mac" table and its claims', () => {
  it('has nine rows of five filled cells in both languages', () => {
    for (const locale of locales) {
      const { head, rows } = privacyCopy[locale].leave;
      expect(head, locale).toHaveLength(5);
      expect(rows, locale).toHaveLength(9);
      for (const row of rows) {
        expect(row, `${locale}: ${row[0]}`).toHaveLength(5);
        for (const cell of row) expect(cell.trim(), `${locale}: ${row[0]}`).not.toBe('');
      }
    }
  });

  it('has one claim with a source for every row, and no claim for a row that is not there', () => {
    const ids = Array.from({ length: rows }, (_, row) => {
      const found = rowClaim(row);
      expect(found, `row ${row + 1}`).toHaveLength(1);
      expect(found[0]!.source, `row ${row + 1}`).toContain(`row ${row + 1} of`);
      return found[0]!.id;
    });
    expect(productClaims.filter(({ id }) => id.startsWith('privacy-')).map(({ id }) => id)).toEqual(
      ['privacy-policy', ...ids],
    );
  });

  it('keeps a claim unreleased unless verifiedIn names the release it was checked on (ADR 0005)', () => {
    for (const claim of productClaims.filter(({ id }) => id.startsWith('privacy-')))
      if (claim.status === 'shipped') expect(claim.verifiedIn, claim.id).toMatch(/^v\d/);
      else expect(claim.status, claim.id).toBe('unreleased');
  });

  it('names each recipient', () => {
    for (const locale of locales) {
      const where = privacyCopy[locale].leave.rows.map((row) => row[1]!);
      for (const cell of where.slice(0, 5)) expect(cell, locale).toContain('Anthropic');
      expect(where[5], locale).toContain('Hugging Face');
      expect(where[6], locale).toContain('lintelapp.com/appcast.xml');
      expect(where[7], locale).toContain('GitHub Releases');
    }
  });
});

/** The HTML of the page in one of its two looks, with `updatedOn` as its date. */
async function render(look: Look, locale: Locale, updatedOn: string) {
  vi.resetModules();
  vi.doMock('@/content/privacy', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/content/privacy')>()),
    privacyUpdatedOn: updatedOn,
  }));
  const { privacyRoute } =
    look === 'legacy'
      ? await import('@/templates/privacy-v5')
      : await import('@/templates/privacy');
  const stream = await renderToReadableStream(createElement(privacyRoute(locale).Page));
  await stream.allReady;
  return (await new Response(stream).text()).replaceAll('<!-- -->', '');
}
type Look = 'legacy' | 'v7';
const looks: readonly Look[] = ['legacy', 'v7'];

/** The words of an HTML fragment as a reader gets them, without tags. */
const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replaceAll('&amp;', '&')
    .replaceAll('&#x27;', "'")
    // Headings keep a one-letter word with the next one (`lib/typography.ts`).
    .replaceAll('\u00a0', ' ');

describe('one text in two looks', () => {
  it.each(looks)('the %s page shows every sentence of the policy in <main>', async (look) => {
    for (const locale of locales) {
      const html = await render(look, locale, '2027-01-04');
      const main = words(/<main\b[^]*<\/main>/.exec(html)![0]);
      const { meta, updated, datePlaceholder, ...shown } = privacyCopy[locale];
      // The eyebrow is the small label above the title; the rest is the text itself.
      for (const text of strings(shown).filter((value) => !['p', 'h3', 'ul'].includes(value)))
        expect(main, `${locale}: ${text}`).toContain(plainText(text));
      expect(meta.description).toBe(privacyCopy[locale].intro[0]);
      expect(main).toContain(updated.split('{date}')[0]!);
      expect(main).not.toContain(datePlaceholder);
    }
  });
});

describe('the names that the page shows', () => {
  // The audit that seo.spec.ts runs on the export, here without a build.
  it.each(looks)('passes the name audit of the export in the %s look', async (look) => {
    const audit = exportCopyIssues();
    for (const [locale, file] of [
      ['en', 'en/privacy/index.html'],
      ['pl', 'pl/prywatnosc/index.html'],
    ] as const)
      expect(
        audit(`<body>${await render(look, locale, '2027-01-04')}</body>`, file, locale),
      ).toEqual([]);
  });
});

describe('the publication date', () => {
  it('is empty, or a day that may go out', () => {
    if (privacyUpdatedOn !== '') expect(publicationDateProblem(privacyUpdatedOn)).toBeUndefined();
  });

  it('may be today, or tomorrow in UTC, but no later and not before the text was approved', () => {
    const now = Date.parse('2027-01-04T23:30:00Z');
    const problem = (value: string) => publicationDateProblem(value, now);
    for (const value of ['2026-12-28', '2027-01-04', '2027-01-05'])
      expect(problem(value), value).toBeUndefined();
    for (const value of ['', '2027-02-29', '04.01.2027'])
      expect(problem(value), value).toBe('is empty or not a real date');
    for (const value of ['0000-01-01', '2026-12-27'])
      expect(problem(value), value).toContain('is before the day the text was approved');
    for (const value of ['2027-01-06', '2099-01-01'])
      expect(problem(value), value).toBe('is in the future');
    // The page itself shows any real day, so a preview can have the planned one.
    expect(isPublicationDate('2099-01-01')).toBe(true);
  });

  it.each(looks)(
    'marks the %s page while it is empty or no real day, so a production build stops',
    async (look) => {
      for (const locale of locales)
        for (const date of ['', '2026-02-30']) {
          const html = await render(look, locale, date);
          expect(html).toContain(
            `<span class="ph" data-missing-date="">${privacyCopy[locale].datePlaceholder}</span>`,
          );
          expect(html).not.toContain('<time');
        }
    },
  );

  it.each(looks)('shows the day on the %s page in the language of the page', async (look) => {
    const day = { en: '4 January 2027', pl: '4 stycznia 2027' };
    for (const locale of locales) {
      const html = await render(look, locale, '2027-01-04');
      const [before] = privacyCopy[locale].updated.split('{date}');
      expect(html).toContain(
        `${before}<time data-publication-date="" dateTime="2027-01-04">${day[locale]}</time>`,
      );
      expect(html).not.toContain('data-missing-date');
    }
  });
});
