import type { Graph, WithContext, BreadcrumbList } from 'schema-dts';
import type { CatalogProduct } from '@/content/catalog';
import {
  allowedInDiscovery,
  allowedInStructuredData,
  productClaims,
  shippedCatalogNames,
  type Claim,
} from '@/content/claims';
import type { EvidenceContext } from '@/content/evidence';
import type { Messages } from '@/content/messages';
import type { Locale } from '@/lib/i18n';
import type { ReleaseInfo } from '@/lib/release';
import { pathFor } from '@/lib/seo';

/** Serialises for an inline `<script type="application/ld+json">`: `<` is escaped so no text can close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const MIT = 'https://opensource.org/licenses/MIT';

function breadcrumbs(
  site: string,
  items: Array<{ name: string; path: string }>,
): WithContext<BreadcrumbList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${site}${item.path}`,
    })),
  };
}

/** The unfiltered candidates are also audited, so the filter cannot hide an unbound question. */
export function faqCandidates(items: Messages['faq']['items']) {
  return items.map(({ question, answer }) => ({
    '@type': 'Question' as const,
    name: question,
    acceptedAnswer: { '@type': 'Answer' as const, text: answer },
  }));
}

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
    claims = productClaims,
  } = args;
  const verified = (id: string) =>
    claims.some((claim) => claim.id === id && allowedInDiscovery(claim, verification));
  const real = release.source === 'github';
  const url = `${site}${pathFor(locale, 'home')}`;
  const org = `${site}/#organization`;
  const names = shippedCatalogNames(visibleProducts, verification);
  const faq = faqCandidates(messages.faq.items).filter((_, i) =>
    allowedInStructuredData('faq.items', i, verification, claims),
  );
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': org,
        name: messages.nav.brand,
        url: `${site}/`,
        logo: `${site}/icons/icon-512.png`,
        ...(real ? { sameAs: [`https://github.com/${release.repo}`] } : {}),
      },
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
