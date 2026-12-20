import { claimsForKey, type Claim } from '@/content/claims';
import { getMessages, type Locale } from '@/lib/i18n';
import { answerBlocks, pageCopy } from '@/content/copy';
import { movedPageCopy } from '@/content/moved-page';
import { isTechnical } from './discovery-fields';

export type Text = {
  value: string;
  path: string;
  locale: Locale;
  faqIndex?: number;
  surface?: string;
  field?: string;
};

export function strings(
  value: unknown,
  path: string,
  locale: Locale,
  surface?: 'graph' | 'metadata' | 'manifest' | 'viewport',
  field = '',
): Text[] {
  if (value === null || value === undefined) return [];
  if (value instanceof URL) value = value.href;
  if (Array.isArray(value))
    return value.flatMap((item, index) =>
      strings(item, `${path}.${index}`, locale, surface, field),
    );
  if (typeof value !== 'object') {
    const text = String(value);
    const destination =
      surface === 'metadata' && field.startsWith('other.')
        ? `meta.content.${field.slice('other.'.length).toLowerCase()}`
        : `${surface}.${field}`;
    if (surface && isTechnical(destination, text)) return [];
    return typeof value === 'string' ? [{ value, path, locale, surface, field }] : [];
  }
  const parent = value as Record<string, unknown>;
  return Object.entries(parent).flatMap(([key, child]) => {
    const childPath = path ? `${path}.${key}` : key;
    const type = typeof parent['@type'] === 'string' ? parent['@type'] : undefined;
    const childField =
      surface === 'graph'
        ? [type, key].filter(Boolean).join('.')
        : [field, key].filter(Boolean).join('.');
    return strings(child, childPath, locale, surface, childField);
  });
}

export const copy = (value: unknown, locale: Locale) => strings(value, '', locale);
export const graphText = (data: unknown, origin: string, locale: Locale) =>
  strings(data, origin, locale, 'graph');

const htmlEntities = new Map([
  ['amp', '&'],
  ['quot', '"'],
  ['apos', "'"],
  ['lt', '<'],
  ['gt', '>'],
  ['nbsp', '\u00a0'],
]);
function decodeHtml(value: string) {
  return value.replace(
    /&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi,
    (original, entity: string) => {
      if (!entity.startsWith('#')) return htmlEntities.get(entity.toLowerCase()) ?? original;
      const hex = entity[1]?.toLowerCase() === 'x';
      const point = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return point <= 0x10ffff ? String.fromCodePoint(point) : original;
    },
  );
}

// Work on generated markup and keep quoted attribute values intact, including any > inside them.
const tags = /<(\/?)([a-z][\w:-]*)(?=\s|\/?>)((?:[^'"<>]|"[^"]*"|'[^']*')*)>/gi;
const attributes = (text: string) =>
  Object.fromEntries(
    [...text.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(
      ([, name, double, single, unquoted]) => [
        name!.toLowerCase(),
        decodeHtml((double ?? single ?? unquoted)!),
      ],
    ),
  );
const withoutRawText = (html: string) =>
  html.replace(/<!--[^]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');

export function htmlText(html: string, path: string, locale: Locale, includeBody = false): Text[] {
  const markup = withoutRawText(html);
  const titles = [...markup.matchAll(/<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/gi)].map(
    ([, value], index) => ({ path: `${path}:title.${index}`, locale, value: decodeHtml(value!) }),
  );
  const metadata = [...markup.matchAll(tags)]
    .filter(([, close, name]) => !close && /^(?:meta|link)$/i.test(name!))
    .flatMap(([, , tag, raw], index) => {
      const values = attributes(raw!);
      const name = (
        values.name ??
        values.property ??
        values['http-equiv'] ??
        values.itemprop
      )?.toLowerCase();
      return Object.entries(values).flatMap(([attribute, value]) => {
        const field =
          tag!.toLowerCase() === 'link'
            ? `link.${attribute}`
            : attribute === 'content'
              ? `meta.content.${name ?? 'unlabelled'}`
              : `meta.attr.${attribute}`;
        return isTechnical(field, value)
          ? []
          : [{ path: `${path}:${field}.${index}`, locale, value }];
      });
    });
  const body = includeBody
    ? markup
        .replace(/<!doctype\s+html>/gi, '')
        .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '')
        .replace(tags, '\u0000')
        .split('\u0000')
    : [];
  // The OG image and moved-page stub have copy in their text nodes.
  const bodyText = body
    .map((text) => decodeHtml(text).trim())
    .filter((text) => text && !(text === '.' && isTechnical('html.separator', text)))
    .map((value, index) => ({ path: `${path}:text.${index}`, locale, value }));
  return [...titles, ...metadata, ...bodyText];
}

export function visibleHtmlText(html: string): string[] {
  const body = withoutRawText(html).match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? '';
  const labels: string[] = [];
  const text = body.replace(tags, (_, close: string, name: string, raw: string) => {
    const values = close ? {} : attributes(raw);
    for (const [attribute, value] of Object.entries(values)) {
      if (/^(?:title|alt|placeholder|aria-(?:label|description))$/.test(attribute))
        labels.push(value);
    }
    return /^(?:span|em|strong|a|b|i|u|mark|small|sub|sup|code|abbr|cite|kbd|q|s|bdi|bdo|data|time|var|samp|label|wbr)$/i.test(
      name,
    )
      ? '\u0001'
      : '\n';
  });
  // Scan the joined inline text and every single text node: adjacent inline labels can hide
  // a word boundary that the joined text loses.
  const joined = text.replaceAll('\u0001', '').split('\n');
  const nodes = text.split(/[\u0001\n]/);
  return [...new Set([...joined, ...nodes].map(decodeHtml).filter(Boolean)), ...labels];
}

// `faq` of a page names its answers by id, and an answer names its claims; neither is shown.
const notShown = /^(?:pages\.[^.]+\.faq\.\d+|answers\..+\.(?:id|claims\.\d+))$/;

export function translatedCopy(locale: Locale) {
  return copy(
    {
      ...getMessages(locale),
      movedPage: movedPageCopy[locale],
      pages: pageCopy[locale],
      answers: answerBlocks[locale],
    },
    locale,
  ).filter(({ path }) => !notShown.test(path));
}

/** The claims of a copy key. The answers of the v7 pages name theirs themselves (`content/copy.ts`). */
export function claimsOfKey(claims: readonly Claim[], key: string, index?: number): Claim[] {
  const [, block, item] = /^answers\.([^.]+)\.(\d+)\./.exec(key) ?? [];
  if (!block) return claimsForKey(claims, key, index);
  const ids = answerBlocks.en[block]?.[Number(item)]?.claims ?? [];
  return claims.filter(({ id }) => ids.includes(id));
}

export function copyKeys(
  { value, faqIndex }: Text,
  translations: Text[],
  claims: readonly Claim[],
) {
  const keys = translations.flatMap<{ key: string; index?: number }>(
    ({ value: candidate, path: key }) => {
      if (value !== candidate) return [];
      const faq = /^faq\.items\.(\d+)\./.exec(key);
      if (faqIndex !== undefined && Number(faq?.[1]) !== faqIndex) return [];
      return faq ? [{ key: 'faq.items', index: Number(faq[1]) }] : [{ key, index: undefined }];
    },
  );
  const covered = keys.filter(({ key, index }) => claimsOfKey(claims, key, index).length);
  return { keys, covered };
}

export function jsonLdBlocks(html: string): Record<string, unknown>[] {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].flatMap(([, raw, json]) =>
    attributes(raw!).type?.toLowerCase() === 'application/ld+json' ? [JSON.parse(json!)] : [],
  );
}
