import type { Graph, WithContext, BreadcrumbList } from 'schema-dts';
import type { CatalogProduct } from '@/content/catalog';
import { allowedInStructuredData, shippedCatalogNames } from '@/content/claims';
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

/**
 * Home page graph: Organization, WebSite, SoftwareApplication, FAQPage, BreadcrumbList. Release facts
 * (`softwareVersion`, `downloadUrl`, `sameAs`) are only emitted when they came from a real GitHub
 * release fetched during the build.
 */
export function homeGraph(args: {
  site: string;
  locale: Locale;
  messages: Messages;
  release: ReleaseInfo;
  visibleProducts?: readonly CatalogProduct[];
}): Graph {
  const { site, locale, messages, release, visibleProducts = [] } = args;
  const real = release.source === 'github';
  const url = `${site}${pathFor(locale, 'home')}`;
  const org = `${site}/#organization`;
  const names = shippedCatalogNames(visibleProducts);
  const faq = messages.faq.items.filter((_, i) => allowedInStructuredData('faq.items', i));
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
        ...(names.length ? { featureList: names.join(', ') } : {}),
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'macOS 26',
        processorRequirements: 'Apple silicon',
        license: MIT,
        inLanguage: locale,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
        publisher: { '@id': org },
        ...(real ? { softwareVersion: release.version, downloadUrl: release.dmgUrl } : {}),
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        inLanguage: locale,
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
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
