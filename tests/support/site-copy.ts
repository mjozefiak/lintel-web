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

/** `badged` are the products that the page shows with the badge of their route. */
export function visibleNameMatcher(
  verification: EvidenceContext = {},
  badged: ReadonlySet<string> = new Set(),
) {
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
  return catalogNameMatcher(catalog, (id) => allowed.has(id) || badged.has(id));
}

// What `components/CatalogName.tsx` renders: the name, and the badge right after it.
const badge = /<span class="catalog-badge" data-route="[\w-]+">[^<]*<\/span>/g;
const named = /([^<>]+)<span class="catalog-badge" data-route=/g;

/** The catalogue products that this HTML shows with their badge. */
function badgedProducts(html: string): Set<string> {
  const names = new Set([...html.matchAll(named)].map(([, name]) => name!.trim()));
  return new Set(
    catalog
      .filter(({ name, polishName }) => names.has(name) || (polishName && names.has(polishName)))
      .map(({ id }) => id),
  );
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
  // B1 (ADR 0010, R26): a page of the new look may name every product of the catalogue, whatever its
  // status, when the page also shows that product with the badge of its route (`CatalogName`).
  const newPages = new Set(
    pagesOf('v7')
      .filter((page) => !page.legacy)
      .flatMap(({ id }) => locales.map((lang) => `${pathFor(lang, id).slice(1)}index.html`)),
  );
  return (html: string, file: string, locale: Locale) => {
    const isNew = newPages.has(file);
    const visibleNames = isNew ? visibleNameMatcher(verification, badgedProducts(html)) : oldNames;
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
    // Without its badge, which would run into the name (“ObsidianComing”).
    for (const text of visibleHtmlText(isNew ? html.replace(badge, ' ') : html)) {
      if (isNew && credits.includes(text)) continue;
      for (const name of visibleNames(text))
        issues.push(`${file}: visible name ${name} in ${JSON.stringify(text)}`);
    }
    return issues;
  };
}
