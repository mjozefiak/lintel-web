import { pathToFileURL } from 'node:url';
import {
  catalog,
  catalogBadge,
  catalogClaim,
  isRouted,
  routeClaims,
  routes,
} from '../content/catalog.ts';
import { launchBlockers, productClaims } from '../content/claims.ts';
import { matrixReviews } from '../content/compare-matrix.ts';
import { en, catalogBadges as enBadges } from '../content/en.ts';
import { facts, findRouteFact, routeFacts } from '../content/facts.ts';
import { pages } from '../content/pages.ts';
import { pl, catalogBadges as plBadges } from '../content/pl.ts';
import { privacyUpdatedOn, publicationDateProblem } from '../content/privacy.ts';

import { verifyEvidence } from '../content/evidence.ts';
import { appRepo, configuredAppRepo } from './lib/app-repo.mjs';
import { checkSummaries } from './lib/changelog-summaries.mjs';
import { loadClaimEvidence } from './lib/claim-evidence.mjs';
import { publishedNewestFirst, releasePages } from './lib/releases.mjs';

const legal = { en: en.legal, pl: pl.legal };
const badges = { en: enBadges, pl: plBadges };

function addVerificationIssues(issues, label, claim, verification) {
  if (claim.status !== 'shipped') return;
  const problem = verifyEvidence(claim.verifiedIn, verification, claim);
  if (problem) issues.push(`${label}: ${problem}`);
}

export function launchIssues({
  products = catalog,
  evidence = routeFacts,
  claims = productClaims,
  registry = pages,
  legalCopy = legal,
  badgeLabels = badges,
  privacyDate = privacyUpdatedOn,
  verification = {},
  repository = appRepo(process.env),
} = {}) {
  const issues = launchBlockers(claims, products).map(
    (claim) => `Claim ${claim.id}: ${claim.status}`,
  );
  if (verification.repository && verification.repository !== repository)
    issues.push(
      `Claim evidence repository ${verification.repository} differs from download repository ${repository}`,
    );
  for (const claim of claims) {
    addVerificationIssues(issues, `Claim ${claim.id}`, claim, verification);
  }

  for (const entry of products) {
    const { route } = entry;
    const label = `${entry.name} (${entry.id})`;
    if (!routes.includes(route)) {
      issues.push(`${label}: missing or unknown route`);
      continue;
    }
    const claim = catalogClaim(entry, products, evidence, verification);
    const badge = catalogBadge(entry, claim.status);
    for (const [locale, labels] of Object.entries(badgeLabels)) {
      if (!labels[badge]?.trim()) issues.push(`${label}: missing ${locale} badge for ${badge}`);
    }

    if (claim.status === 'coming') continue;
    if (isRouted(route)) {
      const provider = products.find((candidate) => candidate.id === routeClaims[route]);
      if (provider?.route !== 'native' || provider.native?.status !== 'shipped') {
        issues.push(`${label}: route ${route} requires shipped ${routeClaims[route]}`);
      }
      const fact = findRouteFact(evidence, entry.id, route);
      if (!fact) issues.push(`${label}: missing dated source for route ${route}`);
      if (route === 'endpoint') {
        const problem = verifyEvidence(fact?.verifiedIn, verification);
        if (problem) issues.push(`${label}: endpoint run: ${problem}`);
      }
    } else if (claim.status !== 'shipped') {
      issues.push(`${label}: ${claim.status}`);
    }
    if (!isRouted(route)) addVerificationIssues(issues, label, claim, verification);
  }

  for (const page of registry) {
    if (!page.published) issues.push(`Page ${page.id}: unpublished`);
  }

  const privacy = registry.find(({ id }) => id === 'privacy');
  const dateProblem = privacy?.published && publicationDateProblem(privacyDate);
  if (dateProblem)
    issues.push(`Privacy page: the publication date ${dateProblem} (content/privacy.ts)`);

  for (const [locale, copy] of Object.entries(legalCopy)) {
    const { title, description, intro, sections } = copy;
    const text = [
      title,
      description,
      intro,
      ...sections.flatMap(({ heading, text }) => [heading, text]),
    ];
    if (text.some((line) => /\[[^\]]+\]/.test(line))) {
      issues.push(`Legal page (${locale}): bracketed placeholders`);
    }
  }
  return issues;
}

const reviewed = [...facts, ...routeFacts, ...matrixReviews()];

export function overdueFacts(today, numbers = reviewed) {
  return numbers.filter((fact) => fact.reviewOn && fact.reviewOn < today);
}

async function checkLaunch() {
  const env = process.env;
  const verification = await loadClaimEvidence(env, {
    remote: Boolean(configuredAppRepo(env) || env.GITHUB_ACTIONS === 'true'),
  });
  const issues = launchIssues({ verification });
  if (issues.length) {
    console.error(`Launch blocked (${issues.length} items):\n- ${issues.join('\n- ')}`);
    process.exitCode = 1;
  } else {
    console.log('Launch gate passed.');
  }
  const unused = productClaims.filter((claim) => claim.keys.length === 0);
  if (unused.length) {
    console.warn(`Claims without copy keys: ${unused.map(({ id }) => id).join(', ')}`);
  }
}

const strings = (value) =>
  typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(strings);
const at = (value, path) => path.reduce((node, part) => node?.[part], value);

/** The copy of a page. The comparisons (`compare`, `vs`, `vs-<app>`) have a folder of their own. */
async function pageModule(locale, page) {
  const own = { compare: 'shared', vs: 'hub' }[page] ?? /^vs-(.+)/.exec(page)?.[1];
  const copy = own
    ? await import(`../content/${locale}/vs/${own}.ts`)
    : await import(`../content/${locale}/${page}.ts`);
  const words = Object.values(copy)[0];
  if (page !== 'compare') return words;
  const { matrixWords } = await import('../content/compare-words.ts');
  return { ...words, matrix: matrixWords(locale) };
}

/** The texts of a claim in both languages, for a person to read again. */
async function claimSentences(claim) {
  const demos = await import('../content/demos.ts');
  const lines = [];
  for (const key of claim.keys) {
    const path = key.split('.');
    if (path[0] === 'demos') {
      lines.push(...strings(at(demos, path.slice(1))).map((text) => `${key}: "${text}"`));
      continue;
    }
    for (const [locale, messages] of Object.entries({ en, pl })) {
      const [source, rest] =
        path[0] === 'pages' ? [await pageModule(locale, path[1]), path.slice(2)] : [messages, path];
      lines.push(...strings(at(source, rest)).map((text) => `${locale} ${key}: "${text}"`));
    }
  }
  // The answers of the v7 pages name their claims themselves.
  for (const locale of ['en', 'pl']) {
    const blocks = await import(`../content/${locale}/answers.ts`);
    for (const answer of Object.values(blocks).flat())
      if (answer.claims.includes(claim.id))
        lines.push(`${locale} answer ${answer.id}: "${answer.answer}"`);
  }
  return lines;
}

/** One entry for each claim that the newest published app release is past (`Claim.recheck`). */
export async function recheckIssues(releases, claims = productClaims) {
  const [newest] = publishedNewestFirst(releases);
  if (!newest) return [];
  const tag = newest.release.tag_name;
  const due = claims.filter(({ recheck }) => recheck && recheck.release !== tag);
  return Promise.all(
    due.map(async (claim) =>
      [
        `Review ${claim.id}: checked for ${claim.recheck.release}, changes with ${claim.recheck.change}; ${tag} is published.`,
        ...(await claimSentences(claim)).map((line) => `  ${line}`),
      ].join('\n'),
    ),
  );
}

export async function checkFreshness(env = process.env, pagesOf = releasePages) {
  const overdue = overdueFacts(new Date().toISOString().slice(0, 10));
  if (overdue.length) {
    console.error(
      overdue.map((fact) => `Overdue: ${fact.id ?? fact.catalogId} (${fact.reviewOn})`).join('\n'),
    );
    process.exitCode = 1;
  } else {
    console.log('All scheduled fact reviews are current.');
  }
  const releases = [];
  try {
    const pages = pagesOf({ repo: appRepo(env), token: env.GITHUB_TOKEN });
    for await (const page of pages) releases.push(...page);
    // A wrong repository must not pass as "nothing to review".
    if (!releases.length) throw new Error('the repository has no release');
  } catch (error) {
    console.error(`Could not read the app releases: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  const due = await recheckIssues(releases);
  if (due.length) {
    console.error(due.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('No claim is past the app release it was checked for.');
  }
}

/**
 * The `Review dates` check: both halves always run, and either one fails it.
 * @param {Record<string, string | undefined>} env
 */
export async function checkReviewDates(
  env,
  { freshness = checkFreshness, summaries = checkSummaries } = {},
) {
  await freshness(env);
  if (!(await summaries(env))) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--freshness') await checkReviewDates(process.env);
  else if (process.env.SITE_LIVE === '1') await checkLaunch();
  else console.log('Launch gate skipped (SITE_LIVE is off).');
}
