import type { Graph, WithContext, BreadcrumbList } from 'schema-dts';
import type { CatalogProduct } from '@/content/catalog';
import {
  allowedInDiscovery,
  allowedInStructuredData,
  productClaims,
  shippedCatalogNames,
  type Claim,
} from '@/content/claims';
import type { Answer } from '@/content/copy';
import type { EvidenceContext } from '@/content/evidence';
import { isV7 } from '@/lib/design';
import { V7_ICONS } from '@/lib/design-assets';
import type { Messages } from '@/content/messages';
import { pageById, type PageId } from '@/content/pages';
import type { ReleaseInfo } from '@/lib/release';
import { pathFor } from '@/lib/seo';
import { getMessages, type Locale } from '@/lib/i18n';

/** Serialises for an inline `<script type="application/ld+json">`: `<` is escaped so no text can close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const MIT = 'https://opensource.org/licenses/MIT';

const listItems = (site: string, items: Array<{ name: string; path: string }>) =>
  items.map((item, i) => ({
    '@type': 'ListItem' as const,
    position: i + 1,
    name: item.name,
    item: `${site}${item.path}`,
  }));

function breadcrumbs(
  site: string,
  items: Array<{ name: string; path: string }>,
): WithContext<BreadcrumbList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: listItems(site, items),
  };
}

/** The unfiltered candidates are also audited, so the filter cannot hide an unbound question. */
export function faqCandidates(items: readonly { question: string; answer: string }[]) {
  return items.map(({ question, answer }) => ({
    '@type': 'Question' as const,
    name: question,
    acceptedAnswer: { '@type': 'Answer' as const, text: answer },
  }));
}

const organizationId = (site: string) => `${site}/#organization`;

/** Who publishes Lintel. The same node on the home pages and on the About page. */
const organization = (site: string, name: string, release: ReleaseInfo) => ({
  '@type': 'Organization' as const,
  '@id': organizationId(site),
  name,
  url: `${site}/`,
  // The Lintel mark in a file of its own: the v7 site icon is Hum, and that is not the logo (step 5.2).
  logo: `${site}${isV7 ? V7_ICONS.logo : '/icons/icon-512.png'}`,
  ...(release.source === 'github' ? { sameAs: [`https://github.com/${release.repo}`] } : {}),
});

/**
 * Home page graph: Organization, WebSite, SoftwareApplication, optional FAQPage, BreadcrumbList.
 * Include FAQPage only if at least one answer has verified shipped claims. Release facts
 * (`softwareVersion`, `downloadUrl`, `sameAs`) come from a real GitHub release fetched during the build.
 */
export function homeGraph(args: {
  site: string;
  locale: Locale;
  messages: Messages;
  release: ReleaseInfo;
  visibleProducts?: readonly CatalogProduct[];
  verification?: EvidenceContext;
  /** The answers that the v7 home shows. Without them the questions of the old home (`messages.faq`). */
  answers?: readonly Answer[];
  /** Override the product claims used to filter FAQ answers. */
  claims?: readonly Claim[];
}): Graph {
  const {
    site,
    locale,
    messages,
    release,
    visibleProducts = [],
    verification,
    answers,
    claims = productClaims,
  } = args;
  const verified = (id: string) =>
    claims.some((claim) => claim.id === id && allowedInDiscovery(claim, verification));
  const real = release.source === 'github';
  const url = `${site}${pathFor(locale, 'home')}`;
  const org = organizationId(site);
  const names = shippedCatalogNames(visibleProducts, verification);
  const faq = answers
    ? faqCandidates(answers.filter((answer) => answerAllowed(answer, verification, claims)))
    : faqCandidates(messages.faq.items).filter((_, i) =>
        allowedInStructuredData('faq.items', i, verification, claims),
      );
  return {
    '@context': 'https://schema.org',
    '@graph': [
      organization(site, messages.nav.brand, release),
      {
        '@type': 'WebSite',
        '@id': `${site}/#website`,
        name: messages.nav.brand,
        url: `${site}/`,
        inLanguage: locale,
        publisher: { '@id': org },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${url}#software`,
        name: messages.nav.brand,
        url,
        description: messages.meta.description,
        ...(names.length ? { featureList: names } : {}),
        applicationCategory: 'BusinessApplication',
        ...(allowedInStructuredData('discovery.operatingSystem', undefined, verification, claims)
          ? { operatingSystem: messages.discovery.operatingSystem }
          : {}),
        ...(allowedInStructuredData(
          'discovery.processorRequirements',
          undefined,
          verification,
          claims,
        )
          ? { processorRequirements: messages.discovery.processorRequirements }
          : {}),
        ...(verified('license-mit') ? { license: MIT } : {}),
        inLanguage: locale,
        ...(verified('download-price')
          ? { offers: { '@type': 'Offer' as const, price: 0, priceCurrency: 'USD' } }
          : {}),
        publisher: { '@id': org },
        ...(real ? { softwareVersion: release.version, downloadUrl: release.dmgUrl } : {}),
      },
      ...(faq.length
        ? [
            {
              '@type': 'FAQPage' as const,
              '@id': `${url}#faq`,
              inLanguage: locale,
              mainEntity: faq,
            },
          ]
        : []),
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumbs`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: messages.nav.brand, item: url },
        ],
      },
    ],
  };
}

/** Whether every claim that an answer names is shipped and verified. */
export function answerAllowed(
  answer: Answer,
  verification?: EvidenceContext,
  claims: readonly Claim[] = productClaims,
): boolean {
  return (
    answer.claims.length > 0 &&
    answer.claims.every((id) =>
      claims.some((claim) => claim.id === id && allowedInDiscovery(claim, verification)),
    )
  );
}

/**
 * The graph of a feature page, of Models and of Integrations: breadcrumbs, and `FAQPage` with those of the
 * answers the page shows (`answers`) whose claims are all shipped and verified. Without one such answer
 * there is no `FAQPage`.
 */
export function pageGraph(args: {
  site: string;
  locale: Locale;
  page: PageId;
  /** The name of the home page in the breadcrumbs. */
  home: string;
  answers: readonly Answer[];
  verification?: EvidenceContext;
  claims?: readonly Claim[];
}): Graph {
  const { site, locale, page, home, answers, verification, claims } = args;
  const path = pathFor(locale, page);
  const faq = faqCandidates(
    answers.filter((answer) => answerAllowed(answer, verification, claims)),
  );
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': `${site}${path}#breadcrumbs`,
        itemListElement: listItems(site, [
          { name: home, path: pathFor(locale, 'home') },
          { name: pageById(page).label[locale], path },
        ]),
      },
      ...(faq.length
        ? [
            {
              '@type': 'FAQPage' as const,
              '@id': `${site}${path}#faq`,
              inLanguage: locale,
              mainEntity: faq,
            },
          ]
        : []),
    ],
  };
}

/** The graph of the About page: breadcrumbs and the publisher. It has no questions, so no `FAQPage`. */
export function aboutGraph(args: {
  site: string;
  locale: Locale;
  /** The brand, which is also the name of the home page in the breadcrumbs. */
  brand: string;
  release: ReleaseInfo;
}): Graph {
  const { site, locale, brand, release } = args;
  const path = pathFor(locale, 'about');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': `${site}${path}#breadcrumbs`,
        itemListElement: listItems(site, [
          { name: brand, path: pathFor(locale, 'home') },
          { name: pageById('about').label[locale], path },
        ]),
      },
      organization(site, brand, release),
    ],
  };
}

/**
 * The graph of the Download page: that of `pageGraph`, and `SoftwareApplication` with the version and the
 * file size. Without a release from GitHub there is no version to name, so there is no application either.
 */
export function downloadGraph(args: {
  site: string;
  locale: Locale;
  messages: Messages;
  release: ReleaseInfo;
  /** The size of the file as the page shows it, for example `18 MB`. */
  fileSize: string;
  answers: readonly Answer[];
  verification?: EvidenceContext;
  claims?: readonly Claim[];
}): Graph {
  const { site, locale, messages, release, answers, verification, claims = productClaims } = args;
  const graph = pageGraph({
    site,
    locale,
    page: 'download',
    home: messages.nav.brand,
    answers,
    verification,
    claims,
  });
  if (release.source !== 'github') return graph;
  const url = `${site}${pathFor(locale, 'download')}`;
  return {
    ...graph,
    '@graph': [
      ...graph['@graph'],
      {
        '@type': 'SoftwareApplication',
        '@id': `${url}#software`,
        name: messages.nav.brand,
        url,
        applicationCategory: 'BusinessApplication',
        ...(allowedInStructuredData('discovery.operatingSystem', undefined, verification, claims)
          ? { operatingSystem: messages.discovery.operatingSystem }
          : {}),
        softwareVersion: release.version,
        fileSize: args.fileSize,
        downloadUrl: release.dmgUrl,
      },
    ],
  };
}

export function legalBreadcrumbs(args: {
  site: string;
  locale: Locale;
  home: string;
  legal: string;
}): WithContext<BreadcrumbList> {
  const { site, locale, home, legal } = args;
  return breadcrumbs(site, [
    { name: home, path: pathFor(locale, 'home') },
    { name: legal, path: pathFor(locale, 'legal') },
  ]);
}

/**
 * The graph of a one-to-one comparison: breadcrumbs through the hub, the app Lintel, and `FAQPage` as on a
 * feature page. Nothing about the other app, and no rating (spec, "Structured data").
 */
export function comparisonGraph(args: Parameters<typeof pageGraph>[0]): Graph {
  const { site, locale, page, home, verification, claims = productClaims } = args;
  const path = pathFor(locale, page);
  const [, ...rest] = pageGraph(args)['@graph'];
  const verified = (id: string) =>
    claims.some((claim) => claim.id === id && allowedInDiscovery(claim, verification));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': `${site}${path}#breadcrumbs`,
        itemListElement: listItems(site, [
          { name: home, path: pathFor(locale, 'home') },
          { name: pageById('vs').label[locale], path: pathFor(locale, 'vs') },
          { name: pageById(page).label[locale], path },
        ]),
      },
      {
        '@type': 'SoftwareApplication',
        // The app of the home page: one app, one id, whichever page speaks of it.
        '@id': `${site}${pathFor(locale, 'home')}#software`,
        name: home,
        url: `${site}${pathFor(locale, 'home')}`,
        applicationCategory: 'BusinessApplication',
        ...(allowedInStructuredData('discovery.operatingSystem', undefined, verification, claims)
          ? { operatingSystem: getMessages(locale).discovery.operatingSystem }
          : {}),
        ...(verified('license-mit') ? { license: MIT } : {}),
      },
      ...rest,
    ],
  };
}
