import { catalog } from '@/content/catalog';
import { allowedInDiscovery, discoveryClaims } from '@/content/claims';
import type { EvidenceContext } from '@/content/evidence';
import { catalogNameMatcher } from '@/lib/discovery-names';
import type { Locale } from '@/lib/i18n';
import {
  copyKeys,
  graphText,
  htmlText,
  jsonLdBlocks,
  translatedCopy,
  visibleHtmlText,
} from './discovery-copy';

export function visibleNameMatcher(verification: EvidenceContext = {}) {
  const allowed = new Set(
    discoveryClaims(verification)
      .filter((claim) => allowedInDiscovery(claim, verification))
      .map(({ catalogId }) => catalogId),
  );
  for (const product of catalog) {
    // An explicit native launch commitment allows the name on the page. A fallback
    // status derived for a route awaiting evidence does not authorize new visible copy.
    if (product.shownOnPage?.trim() || product.native?.status === 'shipped-at-launch')
      allowed.add(product.id);
  }
  return catalogNameMatcher(catalog, (id) => allowed.has(id));
}

export function exportCopyIssues(verification: EvidenceContext = {}) {
  const claims = discoveryClaims(verification);
  const allowed = new Set(
    claims
      .filter((claim) => allowedInDiscovery(claim, verification))
      .map(({ catalogId }) => catalogId),
  );
  const discoveryNames = catalogNameMatcher(catalog, (id) => allowed.has(id));
  const visibleNames = visibleNameMatcher(verification);
  return (html: string, file: string, locale: Locale) => {
    const translations = translatedCopy(locale);
    const metadata = [
      ...htmlText(html, file, locale),
      ...jsonLdBlocks(html).flatMap((graph) => graphText(graph, `${file}:JSON-LD`, locale)),
    ];
    const issues = metadata.flatMap((entry) => {
      const { covered } = copyKeys(entry, translations, claims);
      const missing = covered.length ? [] : ['missing claim copy key'];
      return [...missing, ...discoveryNames(entry.value)].map(
        (issue) => `${entry.path}: ${issue} in ${JSON.stringify(entry.value)}`,
      );
    });
    for (const text of visibleHtmlText(html)) {
      for (const name of visibleNames(text))
        issues.push(`${file}: visible name ${name} in ${JSON.stringify(text)}`);
    }
    return issues;
  };
}
