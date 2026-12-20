import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { bandText } from '@/content/band';
import { claims } from '@/content/claims';
import { controlText } from '@/content/controls';
import { answerBlocks } from '@/content/copy';
import * as demos from '@/content/demos';
import { catalogBadges as enBadges } from '@/content/en';
import { facts, type Fact } from '@/content/facts';
import { descriptions, footer, links, menu, shellText } from '@/content/nav';
import { pages } from '@/content/pages';
import { catalogBadges as plBadges } from '@/content/pl';
import { labels } from '@/content/labels';
import { locales } from '@/lib/i18n';
import reviewedCopy from '../fixtures/reviewed-copy.json';
import { copy, translatedCopy } from '../support/discovery-copy';

const within = (path: string, key: string) => path === key || path.startsWith(`${key}.`);
const messageLeaves = locales
  .flatMap(translatedCopy)
  .filter(({ path }) => !/^(stats|around\.performance)\.\d+\.fact$/.test(path));
// These leaves identify demo records, drive conditional rendering or supply CSS class names.
const demoInternals = [
  /^demos\.badgeColors\./,
  /^demos\.notes\.\d+\.(?:id|kind|dot|subTone)$/,
  /^demos\.notes\.\d+\.(?:blocks\.\d+\.(?:id|kind)|tasks\.\d+\.id|comments\.\d+\.(?:block|status))$/,
  /^demos\.(?:record\.summary\.\d+\.kind|clips\.\d+\.type|items\.\d+\.kind)$/,
];
const badgeLeaves = [
  ...copy({ catalogBadges: enBadges }, 'en'),
  ...copy({ catalogBadges: plBadges }, 'pl'),
];
const leaves = [
  ...messageLeaves,
  ...badgeLeaves,
  ...(['en', 'pl'] as const).flatMap((locale) => [
    ...Object.entries(bandText).map(([key, text]) => ({
      value: text[locale],
      path: `band.${key}`,
      locale,
    })),
    ...Object.entries(controlText).map(([key, text]) => ({
      value: text[locale],
      path: `controls.${key}`,
      locale,
    })),
  ]),
  ...(['en', 'pl'] as const).flatMap((locale) => [
    ...Object.entries(links).map(([id, link]) => ({
      value: link.label[locale],
      path: `shell.link.${id}.label`,
      locale,
    })),
    ...menu.flatMap((group) => [
      { value: group.label[locale], path: `shell.menu.${group.id}.label`, locale },
      ...group.columns.map((column, index) => ({
        value: column.title[locale],
        path: `shell.menu.${group.id}.columns.${index}.title`,
        locale,
      })),
    ]),
    ...Object.entries(descriptions).flatMap(([id, entry]) =>
      entry ? [{ value: entry.text[locale], path: `nav.description.${id}`, locale }] : [],
    ),
    ...footer.map((column) => ({
      value: column.title[locale],
      path: `shell.footer.${column.id}.title`,
      locale,
    })),
    ...pages.map((page) => ({
      value: page.label[locale],
      path: `shell.page.${page.id}.label`,
      locale,
    })),
    // `shellText` spreads `controlText`, which is pinned above as `controls.*`.
    ...Object.entries(shellText)
      .filter(([key]) => !(key in controlText))
      .map(([key, text]) => ({
        value: (text as { en: string; pl: string })[locale],
        path: `shell.text.${key}`,
        locale,
      })),
  ]),
  ...copy({ demos }, 'en').filter(
    ({ path }) => !demoInternals.some((pattern) => pattern.test(path)),
  ),
];

// The answers of the v7 pages name their claims themselves, so their keys come from there.
const answerKeys = Object.entries(answerBlocks.en).flatMap(([block, answers]) =>
  answers.flatMap((answer, index) =>
    answer.claims.map((id) => ({ id, key: `answers.${block}.${index}` })),
  ),
);
const claimLeaves = claims.map(({ id, keys, items }) => ({
  id,
  keys: [
    ...keys.flatMap((key) =>
      key === 'faq.items' ? (items ?? []).map((index) => `${key}.${index}`) : [key],
    ),
    ...answerKeys.filter((answer) => answer.id === id).map(({ key }) => key),
  ],
}));

it('gives every message and demo string a claim, fact or reviewed label', () => {
  const paths = [...new Set(leaves.map(({ path }) => path))];
  const claimKeys = claimLeaves.flatMap(({ keys }) => keys);
  const factKeys = (facts as readonly Fact[]).flatMap(({ keys }) => keys ?? []);
  const coverageKeys = [...claimKeys, ...factKeys];
  const labelKeys = new Set<string>();
  const issues: string[] = [];
  for (const { path, reason } of labels) {
    if (!reason?.trim()) issues.push(`missing reason for label ${path}`);
    const matching = paths.filter((key) =>
      path.endsWith('.*') ? key.startsWith(path.slice(0, -1)) : key === path,
    );
    if (!matching.length) issues.push(`label ${path} matches no copy key`);
    for (const key of matching) {
      if (claimKeys.some((claim) => within(key, claim))) issues.push(`label ${key} has a claim`);
      labelKeys.add(key);
    }
  }
  for (const path of paths) {
    if (!coverageKeys.some((key) => within(path, key)) && !labelKeys.has(path))
      issues.push(`no claim, fact or label for ${path}`);
  }
  expect(issues).toEqual([]);
});

it('pins each fact reference to the message position its keys describe', () => {
  for (const { locale, path, value } of locales.flatMap(translatedCopy)) {
    const match = /^(stats|around\.performance)\.(\d+)\.fact$/.exec(path);
    if (!match) continue;
    const owners = (facts as readonly Fact[]).filter(({ keys }) =>
      keys?.some((key) => key.startsWith(`${match[1]}.${match[2]}.`)),
    );
    for (const owner of owners) expect(value, `${locale} ${path}`).toBe(owner.id);
  }
});

it('matches the reviewed English and Polish copy for every claim, fact and label', () => {
  const keys = new Set([
    ...claimLeaves.flatMap(({ keys }) => keys),
    ...(facts as readonly Fact[]).flatMap(({ keys }) => keys ?? []),
    ...labels.map(({ path }) => path),
  ]);
  const current = Object.fromEntries(
    [...keys].map((key) => {
      const matches = key.endsWith('.*')
        ? (path: string) => path.startsWith(key.slice(0, -1))
        : (path: string) => within(path, key);
      const values = leaves
        .filter(({ path }) => matches(path))
        .map(({ locale, path, value }) => [locale, path, value.normalize('NFC')]);
      const hash = createHash('sha256').update(JSON.stringify(values)).digest('hex').slice(0, 8);
      return [key, hash];
    }),
  );
  if (process.env.UPDATE_REVIEWED_COPY === '1') {
    writeFileSync('tests/fixtures/reviewed-copy.json', `${JSON.stringify(current, null, 2)}\n`);
    return;
  }
  const pinned: Record<string, string> = reviewedCopy;
  const issues: string[] = [];
  for (const key of new Set([...Object.keys(pinned), ...Object.keys(current)])) {
    if (pinned[key] !== current[key])
      issues.push(`copy of ${key} changed: review its claim, fact or label, then re-pin`);
  }
  expect(issues).toEqual([]);
});
