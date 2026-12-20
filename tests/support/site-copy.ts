import { catalog } from '@/content/catalog';
import { allowedInDiscovery, discoveryClaims } from '@/content/claims';
import type { EvidenceContext } from '@/content/evidence';
import { shellText } from '@/content/nav';
import { pagesOf, pathFor } from '@/content/pages';
import { catalogNameMatcher } from '@/lib/discovery-names';
import { locales, type Locale } from '@/lib/i18n';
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
    // Visible exceptions need a reason recorded for the catalogue entry.
    if (
      product.shownOnPage?.trim() ||
      (product.native?.status === 'shipped-at-launch' && product.native.note?.trim())
    )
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
  const oldNames = visibleNameMatcher(verification);
  // B1 (ADR 0010): a page of the new look may show every name of the catalogue, with its route badge.
  const newNames = catalogNameMatcher(catalog, () => true);
  const newPages = new Set(
    pagesOf('v7')
      .filter((page) => !page.legacy)
      .flatMap(({ id }) => locales.map((lang) => `${pathFor(lang, id).slice(1)}index.html`)),
  );
  return (html: string, file: string, locale: Locale) => {
    const visibleNames = newPages.has(file) ? newNames : oldNames;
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
    // The credits that R24 and ADR 0009 ask for, word for word: the only place for a name outside the catalogue.
    const credits = [shellText.credLlama[locale], shellText.credMarks[locale]] as string[];
    for (const text of visibleHtmlText(html)) {
      if (newPages.has(file) && credits.includes(text)) continue;
      for (const name of visibleNames(text))
        issues.push(`${file}: visible name ${name} in ${JSON.stringify(text)}`);
    }
    return issues;
  };
}
