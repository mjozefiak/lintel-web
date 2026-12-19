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
import { en, catalogBadges as enBadges } from '../content/en.ts';
import { facts, findRouteFact, hasReleaseEvidence, routeFacts } from '../content/facts.ts';
import { pages } from '../content/pages.ts';
import { pl, catalogBadges as plBadges } from '../content/pl.ts';

const legal = { en: en.legal, pl: pl.legal };
const badges = { en: enBadges, pl: plBadges };

function addVerificationIssues(issues, label, claim) {
  if (claim.status !== 'shipped') return;
  if (!claim.verifiedIn?.trim()) {
    issues.push(`${label}: missing verifiedIn`);
  } else if (claim.subject !== 'site' && !hasReleaseEvidence(claim.verifiedIn)) {
    issues.push(`${label}: verifiedIn must start with a release tag and describe the check`);
  }
}

export function launchIssues({
  products = catalog,
  evidence = routeFacts,
  claims = productClaims,
  registry = pages,
  legalCopy = legal,
  badgeLabels = badges,
} = {}) {
  const issues = launchBlockers(claims).map((claim) => `Claim ${claim.id}: ${claim.status}`);
  for (const claim of claims) {
    addVerificationIssues(issues, `Claim ${claim.id}`, claim);
  }

  for (const entry of products) {
    const { route } = entry;
    const label = `${entry.name} (${entry.id})`;
    if (!routes.includes(route)) {
      issues.push(`${label}: missing or unknown route`);
      continue;
    }
    const claim = catalogClaim(entry, products, evidence);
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
      if (route === 'endpoint' && !hasReleaseEvidence(fact?.verifiedIn)) {
        issues.push(`${label}: missing recorded endpoint run (verifiedIn)`);
      }
    } else if (claim.status !== 'shipped') {
      issues.push(`${label}: ${claim.status}`);
    }
    addVerificationIssues(issues, label, claim);
  }

  for (const page of registry) {
    if (!page.published) issues.push(`Page ${page.id}: unpublished`);
  }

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

export function overdueFacts(today, numbers = [...facts, ...routeFacts]) {
  return numbers.filter((fact) => fact.reviewOn && fact.reviewOn < today);
}

function checkLaunch() {
  const issues = launchIssues();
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

function checkFreshness() {
  const overdue = overdueFacts(new Date().toISOString().slice(0, 10));
  if (overdue.length) {
    console.error(
      overdue.map((fact) => `Overdue: ${fact.id ?? fact.catalogId} (${fact.reviewOn})`).join('\n'),
    );
    process.exitCode = 1;
  } else {
    console.log('All scheduled fact reviews are current.');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--freshness') checkFreshness();
  else if (process.env.SITE_LIVE === '1') checkLaunch();
  else console.log('Launch gate skipped (SITE_LIVE is off).');
}
