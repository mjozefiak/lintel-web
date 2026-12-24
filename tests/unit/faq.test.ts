import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Answer } from '@/content/copy';
import { claims } from '@/content/claims';
import type { EvidenceContext } from '@/content/evidence';
import { faqGroups } from '@/lib/faq';
import { locales, type Locale } from '@/lib/i18n';
import { answerAllowed } from '@/lib/jsonld';
import { taggedFileVerification } from './evidence-fixture';

const state = vi.hoisted(() => ({
  verification: {} as EvidenceContext,
  /** A block of answers that a later step would add to `content/<locale>/answers.ts`. */
  later: [] as Answer[],
}));

vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => release.fromSnapshot() };
});
vi.mock('@/scripts/lib/claim-evidence.mjs', () => ({
  getClaimEvidence: async () => state.verification,
}));
vi.mock('@/content/copy', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/content/copy')>();
  return {
    ...real,
    get answerBlocks() {
      return Object.fromEntries(
        Object.entries(real.answerBlocks).map(([locale, blocks]) => [
          locale,
          { ...blocks, later: state.later },
        ]),
      );
    },
  };
});

afterEach(() => {
  state.verification = {};
  state.later = [];
});

const { answerBlocks } = await vi.importActual<typeof import('@/content/copy')>('@/content/copy');
const aboutSite = (id: string) => claims.find((claim) => claim.id === id)?.subject === 'site';
const written = (locale: Locale) => Object.values(answerBlocks[locale]).flat();
const answer = (id: string, claim: string, faq = true): Answer => ({
  id,
  question: `Question ${id}?`,
  answer: `Answer ${id}.`,
  faq,
  claims: [claim],
});

async function page(locale: Locale) {
  const { faqRoute } = await import('@/templates/faq');
  const stream = await renderToReadableStream(createElement(faqRoute(locale).Page));
  await stream.allReady;
  return new Response(stream).text();
}

const shown = (html: string) =>
  [...html.matchAll(/<summary class="row">([^<]+)<svg[\s\S]*?<\/summary><p>([^<]+)<\/p>/g)].map(
    ([, question, text]) => [question!, text!],
  );
const faqNodes = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(([, json]) => JSON.parse(json!)['@graph'])
    .filter((node: { '@type': string }) => node['@type'] === 'FAQPage');
const inGroup = (id: string, groups: ReturnType<typeof faqGroups>) =>
  groups.find(({ answers }) => answers.some((a) => a.id === id))?.id;

describe('the groups of the FAQ page', () => {
  it('are the five of the spec, and the same answers stand in each in both languages', () => {
    const [en, pl] = locales.map((locale) =>
      faqGroups(written(locale)).map(({ id, answers }) => [id, answers.map((a) => a.id)]),
    );
    expect(en).toEqual(pl);
    expect(en!.map(([id]) => id)).toEqual(['price', 'macs', 'meetings', 'privacy', 'apps']);
  });

  it('place a new answer by its claim, and one with a claim of no group under models and apps', () => {
    const later = [
      answer('new-bot', 'no-bot'),
      answer('new-account', 'no-account'),
      answer('new-apps', 'actions-prepare'),
      answer('new-other', 'manifesto'),
      answer('new-hidden', 'record', false),
    ];
    const groups = faqGroups(later);
    expect(inGroup('new-bot', groups)).toBe('meetings');
    expect(inGroup('new-account', groups)).toBe('price');
    expect(inGroup('new-apps', groups)).toBe('meetings');
    expect(inGroup('new-other', groups)).toBe('apps');
    expect(inGroup('new-hidden', groups)).toBeUndefined();
  });

  it('leave out a question about the website itself', () => {
    expect(claims.find(({ id }) => id === 'site-motion')?.subject).toBe('site');
    expect(faqGroups([answer('motion', 'site-motion')])).toEqual([]);
  });
});

describe.each(locales)('the FAQ page in %s', (locale) => {
  it('asks no question twice', () => {
    const questions = faqGroups(written(locale))
      .flatMap(({ answers }) => answers)
      .map(({ question }) => question);
    expect(questions.length).toBeGreaterThan(20);
    expect(questions.filter((question, i) => questions.indexOf(question) !== i)).toEqual([]);
  });

  it('shows every answer that is for it, once, and a block added later by itself', async () => {
    state.later = [answer('later-one', 'no-bot'), answer('later-two', 'record', false)];
    const questions = shown(await page(locale)).map(([question]) => question);
    const expected = [...written(locale), state.later[0]!]
      // A question about this website, as on the home page, is not for the FAQ (see above).
      .filter(({ faq, claims: ids }) => faq && !ids.every((id) => aboutSite(id)))
      .map(({ question }) => question);
    expect([...questions].sort()).toEqual([...expected].sort());
  });

  it('has in FAQPage exactly the shown answers whose claims are shipped and verified', async () => {
    state.verification = taggedFileVerification;
    const html = await page(locale);
    const allowed = new Set(
      written(locale)
        .filter((a) => a.faq && answerAllowed(a, taggedFileVerification))
        .map(({ question }) => question),
    );
    // Tag-proven today: the licence, the processor and the macOS version.
    expect(allowed.size).toBe(3);
    const [node, ...rest] = faqNodes(html);
    expect(rest).toEqual([]);
    expect(
      node.mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => [
        q.name,
        q.acceptedAnswer.text,
      ]),
    ).toEqual(shown(html).filter(([question]) => allowed.has(question!)));
  });

  it('has no FAQPage when no answer qualifies', async () => {
    const html = await page(locale);
    expect(shown(html).length).toBeGreaterThan(10);
    expect(faqNodes(html)).toEqual([]);
  });

  it('shows a name planned for the launch and keeps it out of FAQPage (R7)', async () => {
    state.verification = taggedFileVerification;
    const planned = claims.find(({ status }) => status === 'shipped-at-launch')!;
    state.later = [answer('later-launch', planned.id)];
    const html = await page(locale);
    expect(shown(html).map(([question]) => question)).toContain('Question later-launch?');
    expect(JSON.stringify(faqNodes(html))).not.toContain('later-launch');
  });
});
