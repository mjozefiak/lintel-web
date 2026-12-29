import {
  catalog,
  catalogBadge,
  catalogClaim,
  catalogRoute,
  integrationGroups,
} from '@/content/catalog';
import { allowedInDiscovery, discoveryClaims } from '@/content/claims';
import { competitorForms, type CompetitorId } from '@/content/competitors';
import { catalogBadges as enBadges } from '@/content/en';
import type { EvidenceContext } from '@/content/evidence';
import { descriptions, shellText } from '@/content/nav';
import { pagesOf, pathFor } from '@/content/pages';
import { isV7 } from '@/lib/design';
import { catalogBadges as plBadges } from '@/content/pl';
import { catalogNameMatcher } from '@/lib/discovery-names';
import { locales, type Locale } from '@/lib/i18n';
import { unknownNames } from './copy-rules';
import {
  disclosedBy,
  disclosedNames,
  isDisclosed,
  privacyFile,
  privacyWords,
} from './privacy-words';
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

// What `components/CatalogName.tsx` renders: the name, and the badge right after it.
const badge = /<span class="catalog-badge" data-route="[\w-]+">[^<]*<\/span>/g;
// The number of a source runs into the name before it (“MacWhisper1”), and an address that is shown word for
// word as its own link is where a fact comes from, not a name that the page uses.
const sourceNumber = /<a class="fact-ref"[^>]*>\d+<\/a>/g;
const sourceAddress = /<a href="https:\/\/(?:www\.)?([^"]+)">\1<\/a>/g;
const named = /([^<>]+)<span class="catalog-badge" data-route="([\w-]+)">([^<]*)<\/span>/g;
const badgeText = { en: enBadges, pl: plBadges };

/** The catalogue products that this HTML shows with the badge of their own route, in its language. */
function badgedProducts(html: string, locale: Locale, demo: boolean): Set<string> {
  const shown = new Set(
    [...html.matchAll(named)].map(([, name, route, text]) => [name!.trim(), route, text].join('|')),
  );
  return new Set(
    catalog
      .filter((product) => {
        const { status } = catalogClaim(product);
        // Its own badge. The names of the Integrations demo stand in lists under a "Coming soon" sign,
        // and there the badge is the route alone (`tests/unit/coming-soon.test.ts` holds the sign).
        const listed = demo && (integrationGroups as readonly string[]).includes(product.group);
        const accepted = [catalogBadge(product, status)];
        if (listed) accepted.push(catalogRoute(product, status));
        return accepted.some((route) =>
          [product.name, product.polishName, product.englishName].some((name) =>
            shown.has([name, route, badgeText[locale][route]].join('|')),
          ),
        );
      })
      .map(({ id }) => id),
  );
}

// The header and the footer of `components/shell/`.
const shell = /<(header|footer) class="(?:nav|foot)"[^]*?<\/\1>/g;

// Step 4.1. The only places that may name a competitor: the hub and the comparison pages, the links to them
// in the header and the footer, and the "Compare" section of a page.
// Home gives its section an id too, so the mark may stand anywhere in the tag.
const compareSection = /<section\b[^>]*\sdata-section="compare"[^>]*>[^]*?<\/section>/g;

export function comparisons() {
  const registered = pagesOf('v7').filter(
    ({ template, published }) => published && (template === 'vs' || template === 'vs-hub'),
  );
  return {
    pages: registered,
    files: new Set(
      registered.flatMap(({ id }) => locales.map((l) => `${pathFor(l, id).slice(1)}index.html`)),
    ),
    competitors: registered.flatMap(({ id, template }) => {
      const forms = template === 'vs' && competitorForms[id.slice('vs-'.length) as CompetitorId];
      return forms ? [forms] : [];
    }),
  };
}

export function exportCopyIssues(verification: EvidenceContext = {}) {
  const claims = discoveryClaims(verification);
  const allowed = new Set(
    claims
      .filter((claim) => allowedInDiscovery(claim, verification))
      .map(({ catalogId }) => catalogId),
  );
  const compared = comparisons();
  const isAllowed = (id: string) => allowed.has(id);
  const oldNames = visibleNameMatcher(verification);
  // B1 (ADR 0010, R26): a page of the new look may name every product of the catalogue, whatever its
  // status, when the page also shows that product with the badge of its route (`CatalogName`). The reasons in
  // `shownOnPage` and `native.note` are about the old pages, so they do not count here. A name that has to
  // stand alone, as in a demo, needs an entry with its exact text and a reason in `ignoreWords`.
  const newPages = new Set(
    pagesOf('v7')
      // Home and the legal page are in both looks (`legacy`), and a v7 build renders their new ones
      // (steps 2.7 and 3.8).
      .filter((page) => !page.legacy || (isV7 && (page.id === 'home' || page.id === 'legal')))
      .flatMap(({ id }) => locales.map((lang) => `${pathFor(lang, id).slice(1)}index.html`)),
  );
  // The v7 legal page shows the text of the old one inside the new header and footer. That text keeps the
  // old page's rules for names; the frame and what the new page adds follow those of the new look.
  const oldTextPages = new Set(
    locales.map((lang) => `${pathFor(lang, 'legal').slice(1)}index.html`),
  );
  /** The pages with the demo of the Integrations page. */
  const demoPages = new Set(
    (['integrations', 'home'] as const).flatMap((id) =>
      locales.map((lang) => `${pathFor(lang, id).slice(1)}index.html`),
    ),
  );
  return (html: string, file: string, locale: Locale) => {
    // The privacy policy is a page of both looks: its v7 build has the new shell (LIN-117, step 3.1).
    const isNew = newPages.has(file) || (privacyFile.test(file) && html.includes('class="foot"'));
    const also = privacyFile.test(file) ? new Set([...privacyWords, ...disclosedNames]) : undefined;
    const competitors = compared.files.has(file) ? compared.competitors : [];
    const discoveryNames = catalogNameMatcher(catalog, isAllowed, competitors);
    const translations = translatedCopy(locale);
    const pageText = htmlText(html, file, locale, true);
    const metadata = [
      ...pageText.filter(({ path }) => !path.startsWith(`${file}:text.`)),
      ...jsonLdBlocks(html).flatMap((graph) => graphText(graph, `${file}:JSON-LD`, locale)),
    ];
    const bodyText = pageText.filter(({ path }) => path.startsWith(`${file}:text.`));
    // The credits that R24 and ADR 0009 ask for, word for word: the only place for a name outside the catalogue.
    const credits = [
      shellText.credLlama[locale],
      shellText.credLlamaFull[locale],
      shellText.credMarks[locale],
    ] as string[];
    const oldText = new Set(
      oldTextPages.has(file)
        ? [
            ...translations
              .filter(({ path }) => /^(?:legal\.|discovery\.legalTitle$)/.test(path))
              .map(({ value }) => value),
            shellText.credLlamaFull[locale],
          ]
        : [],
    );
    const unchecked = (value: string) =>
      isNew && !oldText.has(value)
        ? unknownNames(value, also).filter((name) => !disclosedBy(value, name))
        : [];
    const issues = metadata.flatMap((entry) => {
      const { covered } = copyKeys(entry, translations, claims);
      const missing = covered.length ? [] : ['missing claim copy key'];
      // The module scanner and the rendered audit agree on unlisted names (R24, B1).
      return [...missing, ...discoveryNames(entry.value), ...unchecked(entry.value)].map(
        (issue) => `${entry.path}: ${issue} in ${JSON.stringify(entry.value)}`,
      );
    });
    const check = (part: string, names: (text: string) => string[], skip: string[] = []) => {
      for (const text of visibleHtmlText(part)) {
        if (skip.includes(text)) continue;
        for (const name of names(text)) {
          // The privacy policy names who receives data (privacy-words.ts).
          if ((privacyFile.test(file) && isDisclosed(name)) || disclosedBy(text, name)) continue;
          issues.push(`${file}: visible name ${name} in ${JSON.stringify(text)}`);
        }
      }
    };
    if (!isNew) {
      check(html, oldNames);
      return issues;
    }
    const badged = badgedProducts(html, locale, demoPages.has(file));
    const named = (id: string) => allowed.has(id) || badged.has(id);
    // Without its badge, which would run into the name (“ObsidianComing”).
    const page = html.replace(badge, ' ').replace(sourceNumber, ' ').replace(sourceAddress, ' ');
    const frame = (page.match(shell) ?? []).join('\n');
    const body = page.replace(shell, '\n');
    const links = compared.files.has(file) ? [] : (body.match(compareSection) ?? []);
    check(
      links.length ? body.replace(compareSection, '\n') : body,
      oldTextPages.has(file) ? oldNames : catalogNameMatcher(catalog, named, competitors),
      oldTextPages.has(file) ? credits : [],
    );
    check(
      `<body>${links.join('\n')}</body>`,
      catalogNameMatcher(catalog, named, compared.competitors),
    );
    // One approved menu line reads as a name to the audit: the source link names the host. Only its exact
    // text may stay.
    const approved = descriptions.source ? [descriptions.source.text[locale]] : [];
    const shellNames = catalogNameMatcher(catalog, named, compared.competitors);
    check(
      `<body>${frame}</body>`,
      (text) => shellNames(approved.reduce((rest, line) => rest.replaceAll(line, ''), text)),
      credits,
    );
    for (const { value } of bodyText) {
      for (const name of unchecked(value))
        issues.push(`${file}: visible name ${name} in ${JSON.stringify(value)}`);
    }
    return issues;
  };
}
