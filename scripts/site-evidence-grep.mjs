import { pathToFileURL } from 'node:url';
import { catalog } from '../content/catalog.ts';
import { productClaims } from '../content/claims.ts';
import { evidenceReferences } from '../content/evidence.ts';
import { routeFacts } from '../content/facts.ts';
import { siteEvidenceTags } from './lib/site-evidence.mjs';

export const siteEvidenceRecords = [
  ...productClaims,
  ...catalog.map(({ native }) => native),
  ...routeFacts,
];

/** Playwright --grep pattern selecting every test tagged for a claim with site-test evidence. */
export function siteEvidencePattern(records = siteEvidenceRecords) {
  const tags = siteEvidenceTags(records, evidenceReferences);
  if (!tags.length)
    throw new Error('no claim cites site | test: evidence; refusing to select every test');
  return `\\[(?:${tags.join('|')})\\]`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(siteEvidencePattern());
}
