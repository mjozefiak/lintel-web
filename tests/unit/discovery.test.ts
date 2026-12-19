import { createElement, type ComponentType, type ReactNode } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import type { Metadata } from 'next';
import { expect, it } from 'vitest';
import manifest from '@/app/manifest';
import { catalog } from '@/content/catalog';
import { allowedInDiscovery, claimsForKey, discoveryClaims } from '@/content/claims';
import { ogCopy } from '@/content/og';
import { publishedPages } from '@/content/pages';
import { llmsText } from '@/lib/crawl';
import { getMessages, locales, type Locale } from '@/lib/i18n';
import { faqCandidates } from '@/lib/jsonld';
import { pathFor } from '@/lib/seo';
import { unshippedCatalogNames } from '@/lib/discovery-names';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';

const site = 'https://lintelapp.com';
type Text = { value: string; path: string; locale: Locale; faqIndex?: number };
type RouteModule = {
  default: ComponentType<{ children?: ReactNode }>;
  metadata?: Metadata;
  generateMetadata?: () => Metadata | Promise<Metadata>;
};

// Schema fields carrying URL, identifier, locale, date, type and other machine values.
// A field with an unknown name is descriptive by default, even if its value looks like a URL.
const machineFields: Record<string, readonly string[]> = {
  Organization: ['url', 'logo', 'sameAs'],
  WebSite: ['url', 'inLanguage'],
  SoftwareApplication: [
    'url',
    'applicationCategory',
    'license',
    'softwareVersion',
    'downloadUrl',
    'inLanguage',
  ],
  FAQPage: ['inLanguage'], // mainEntity and its nested answers are audited as content.
  ListItem: ['position', 'item'],
  Offer: ['price', 'priceCurrency'],
};
const jsonLdKeywords = new Set(['@context', '@type', '@id', '@language']);
const metadataFields = new Set([
  'openGraph.type',
  'openGraph.url',
  'openGraph.locale',
  'openGraph.alternateLocale',
  'twitter.card',
  'twitter.siteId',
  'twitter.creatorId',
  'manifest.start_url',
  'manifest.display',
  'manifest.background_color',
  'manifest.theme_color',
]);

function strings(
  value: unknown,
  path: string,
  locale: Locale,
  structural: (
    path: string,
    key: string,
    parent: Record<string, unknown>,
    child: unknown,
  ) => boolean,
): Text[] {
  if (typeof value === 'string') return [{ value, path, locale }];
  if (Array.isArray(value))
    return value.flatMap((item, index) => strings(item, `${path}.${index}`, locale, structural));
  if (!value || typeof value !== 'object') return [];
  const parent = value as Record<string, unknown>;
  return Object.entries(parent).flatMap(([key, child]) => {
    const childPath = path ? `${path}.${key}` : key;
    return structural(childPath, key, parent, child)
      ? []
      : strings(child, childPath, locale, structural);
  });
}

const copy = (value: unknown, locale: Locale) => strings(value, '', locale, () => false);
const graphText = (data: unknown, origin: string, locale: Locale) =>
  strings(
    data,
    origin,
    locale,
    (_, key, node, child) =>
      jsonLdKeywords.has(key) ||
      // Object-valued fields can embed another type whose labels also need auditing.
      (typeof node['@type'] === 'string' &&
        ![child].flat().some((part) => part && typeof part === 'object') &&
        (machineFields[node['@type']]?.includes(key) ?? false)),
  );

function metadataText(metadata: Metadata, locale: Locale): Text[] {
  const { title, description, openGraph, twitter, other } = metadata;
  const custom = Object.fromEntries(
    Object.entries(other ?? {}).filter(([key]) => /^(og:|twitter:)|^description$/.test(key)),
  );
  return strings(
    { title, description, openGraph, twitter, ...custom },
    '',
    locale,
    (path, _key, _parent, child) => {
      const field = path.replace(/\.\d+(?=\.|$)/g, '');
      return (
        metadataFields.has(field) ||
        /^(openGraph|twitter)\.(images|videos|audio)\.(url|secureUrl|width|height|type)$/.test(
          field,
        ) ||
        (/^(openGraph|twitter)\.(images|videos|audio)$/.test(field) && typeof child === 'string') ||
        /^(og:(url|type|locale(?::alternate)?|(?:image|video|audio)(?::(?:url|secure_url|width|height|type))?)|twitter:(card|site:id|creator:id|image))$/.test(
          field,
        )
      );
    },
  );
}

const htmlEntities = new Map([
  ['amp', '&'],
  ['quot', '"'],
  ['apos', "'"],
  ['lt', '<'],
  ['gt', '>'],
]);
function decodeHtml(value: string) {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (original, entity: string) => {
    if (!entity.startsWith('#')) return htmlEntities.get(entity) ?? original;
    const hex = entity[1]?.toLowerCase() === 'x';
    const point = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
    return point <= 0x10ffff ? String.fromCodePoint(point) : original;
  });
}

function htmlMetadata(html: string, path: string, locale: Locale): Text[] {
  const titles = [...html.matchAll(/<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/gi)].map(
    ([, value]) => ({
      path: `${path}:<title>`,
      locale,
      value: decodeHtml(value!),
    }),
  );
  const tags = [...html.matchAll(/<meta\s+([^>]+)>/gi)].flatMap(([, attributes]) => {
    const values = Object.fromEntries(
      [...attributes!.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [
        key,
        decodeHtml(value!),
      ]),
    );
    const name = values.name ?? values.property;
    if (!name || values.content === undefined) return [];
    return metadataText({ other: { [name]: values.content } }, locale).map((text) => ({
      ...text,
      path: `${path}:meta.${text.path}`,
    }));
  });
  return [...titles, ...tags];
}

function llmsCopy(markdown: string): Text[] {
  let locale: Locale = 'en';
  return markdown.split('\n').flatMap((line, index) => {
    const value = line
      .trim()
      .replace(/^(?:#{1,6}|>|[-*+])\s+/, '')
      .trim();
    const language = locales.find(
      (lang) => line.startsWith('## ') && getMessages(lang).discovery.language === value,
    );
    if (language) locale = language;
    const text = value.replace(/\[([^\]]+)\]\([^\s)]+\)/g, '$1');
    return text ? [{ value: text, locale, path: `llms.txt:${index + 1}` }] : [];
  });
}

async function collectDiscovery(): Promise<Text[]> {
  const files = import.meta.glob<RouteModule>('/app/**/{page,layout,global-not-found}.tsx');
  for (const locale of locales) {
    for (const { id } of publishedPages) {
      const route = `/app${pathFor(locale, id)}`;
      expect(files[`${route}page.tsx`], route).toBeDefined();
    }
  }
  // Walk the actual route modules, also covering root, error and layout metadata.
  const routeCopy = await Promise.all(
    Object.entries(files).map(async ([path, load]) => {
      const locale = locales.find((lang) => path.startsWith(`/app/${lang}/`)) ?? 'en';
      const route = await load();
      const metadata = route.generateMetadata ? await route.generateMetadata() : route.metadata;
      const texts = metadata
        ? metadataText(metadata, locale).map((text) => ({ ...text, path: `${path}:${text.path}` }))
        : [];
      if (route.default) {
        const stream = await renderToReadableStream(createElement(route.default));
        await stream.allReady;
        const html = await new Response(stream).text();
        texts.push(...htmlMetadata(html, path, locale));
        for (const [, json] of html.matchAll(
          /<script\b(?=[^>]*\btype="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g,
        )) {
          const data = JSON.parse(json!);
          for (const node of data['@graph'] ?? [data]) {
            if (node['@type'] === 'FAQPage') {
              expect(Array.isArray(node.mainEntity) && node.mainEntity.length > 0, path).toBe(true);
            }
          }
          texts.push(...graphText(data, `${path}:JSON-LD`, locale));
        }
      }
      return texts;
    }),
  );
  const candidates = locales.flatMap((locale) => {
    const { items } = getMessages(locale).faq;
    const questions = faqCandidates(items);
    expect(questions).toHaveLength(items.length);
    return items.flatMap((item, faqIndex) =>
      [
        // Include both the locale source and the actual generated Question before filtering.
        ...copy(item, locale),
        ...graphText(questions[faqIndex], 'FAQ JSON-LD candidate', locale),
      ].map((text) => ({ ...text, faqIndex, path: `faq.items.${faqIndex}:${text.path}` })),
    );
  });
  const images = locales.flatMap((locale) =>
    strings(ogCopy[locale], 'OG image', locale, () => false),
  );
  const webManifest = strings(
    manifest(),
    'manifest',
    'en',
    (path) =>
      metadataFields.has(path) || /^manifest\.icons\.\d+\.(src|sizes|type|purpose)$/.test(path),
  );
  return [
    ...routeCopy.flat(),
    ...candidates,
    ...images,
    ...webManifest,
    ...llmsCopy(llmsText(site, await getClaimEvidence())),
  ];
}

it('binds every discovery string to a locale claim and blocks every unverified catalogue name', async () => {
  const verification = await getClaimEvidence();
  const claims = discoveryClaims(verification);
  const translations = Object.fromEntries(
    locales.map((locale) => [locale, copy(getMessages(locale), locale)]),
  );
  const reviewedCopy = new Set<string>();
  const missing: string[] = [];
  const unshipped: string[] = [];
  for (const entry of await collectDiscovery()) {
    const { value, locale, path, faqIndex } = entry;
    const keys = translations[locale]!.flatMap<{ key: string; index?: number }>(
      ({ value: candidate, path: key }) => {
        if (value !== candidate) return [];
        const faq = /^faq\.items\.(\d+)\./.exec(key);
        if (faqIndex !== undefined && Number(faq?.[1]) !== faqIndex) return [];
        return faq ? [{ key: 'faq.items', index: Number(faq[1]) }] : [{ key, index: undefined }];
      },
    );
    const covered = keys.filter(({ key, index }) => claimsForKey(claims, key, index).length);
    if (!covered.length) {
      missing.push(
        `${locale} ${path}: ${JSON.stringify(value)}${keys.length ? ` (${keys.map(({ key }) => key).join(', ')})` : ' (no matching copy key)'}`,
      );
    }
    for (const { key, index } of covered) {
      const address = index === undefined ? key : `${key}.${index}`;
      // Guard edits inside an already bound key. The snapshot is discovery output, generated
      // from the same enumeration, so append-only edits also require an explicit review.
      reviewedCopy.add(`${locale} ${address} ${value}`);
    }
    for (const name of unshippedCatalogNames(value, catalog, (id) =>
      claims.some((claim) => claim.catalogId === id && allowedInDiscovery(claim, verification)),
    ))
      unshipped.push(`${locale} ${path}: ${name}`);
  }
  expect({ missing, unshipped }).toEqual({ missing: [], unshipped: [] });
  expect([...reviewedCopy].sort()).toMatchSnapshot();
});
