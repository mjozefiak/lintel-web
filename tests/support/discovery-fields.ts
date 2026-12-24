import { validDate } from '@/content/evidence';

const absoluteUrl = (value: string) => {
  const url = URL.parse(value);
  return Boolean(url && ['https:', 'http:'].includes(url.protocol) && !/[\s<>]/u.test(value));
};
const url = (value: string) =>
  absoluteUrl(value) || /^\/(?!\/)[^\s<>\\]*$/u.test(value) || /^#[\w-]+$/u.test(value);
const oneOf =
  (...values: string[]) =>
  (value: string) =>
    values.includes(value);
const digits = (value: string) => /^\d+$/.test(value);
const color = (value: string) => /^#[0-9a-f]{6}$/i.test(value);
const mime = (value: string) => /^(?:image|video|audio)\/[\w.+-]+$/.test(value);
const languages = oneOf('en', 'pl');
const alternateLanguages = oneOf('en', 'pl', 'x-default');
const iconSizes = (value: string) => /^(?:any|\d+x\d+)$/.test(value);
const openGraphLanguages = oneOf('en_US', 'pl_PL');
const robots = (value: string) =>
  /^(?:noindex|index|nofollow|follow)(?:,\s*(?:noindex|index|nofollow|follow))*$/.test(value);

// A field must be identified by destination and pass its value check before it can be skipped.
// Array indices and the concrete JSON-LD node types are supplied by the collector.
const technicalFields: readonly [RegExp, string, (value: string) => boolean][] = [
  [/^graph\.(?:[^.]+\.)?@context$/, 'Schema vocabulary', oneOf('https://schema.org')],
  [
    /^graph\.(?:[^.]+\.)?@type$/,
    'Schema node type',
    oneOf(
      'Organization',
      'WebSite',
      'SoftwareApplication',
      'FAQPage',
      'Question',
      'Answer',
      'BreadcrumbList',
      'ListItem',
      'Offer',
    ),
  ],
  [/^graph\.(?:[^.]+\.)?@id$/, 'Schema identifier', absoluteUrl],
  [/^graph\.@language$/, 'Schema language code', languages],
  [
    /^graph\.(Organization\.(url|logo|sameAs)|WebSite\.url|SoftwareApplication\.(url|downloadUrl)|ListItem\.item)$/,
    'Schema link',
    absoluteUrl,
  ],
  [/^graph\.(WebSite|SoftwareApplication|FAQPage)\.inLanguage$/, 'Schema language code', languages],
  [
    /^graph\.SoftwareApplication\.applicationCategory$/,
    'Schema software category',
    oneOf('BusinessApplication', 'UtilitiesApplication', 'ProductivityApplication'),
  ],
  [
    /^graph\.SoftwareApplication\.license$/,
    'Canonical MIT license identifier',
    oneOf('https://opensource.org/licenses/MIT'),
  ],
  [
    /^graph\.SoftwareApplication\.softwareVersion$/,
    'Release version',
    (value) => /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(value),
  ],
  [
    /^graph\.SoftwareApplication\.fileSize$/,
    'File size in megabytes',
    (value) => /^\d+ MB$/.test(value),
  ],
  [
    /^graph\.(SoftwareApplication|WebSite)\.date(?:Published|Modified)$/,
    'Schema calendar date or ISO UTC date-time',
    (value) =>
      validDate(value.slice(0, 10), '9999-12-31') &&
      (value.length === 10 ||
        (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value) &&
          Number.isFinite(Date.parse(value)))),
  ],
  [/^graph\.ListItem\.position$/, 'Breadcrumb order', digits],
  [/^graph\.Offer\.price$/, 'Numeric price', (value) => /^\d+(?:\.\d+)?$/.test(value)],
  [/^graph\.Offer\.priceCurrency$/, 'Offer currency code', oneOf('USD')],
  [
    /^metadata\.(?:metadataBase|alternates\.(?:canonical|languages\.(?:en|pl|x-default))|(?:openGraph|twitter)\.(?:url|(?:images|videos|audio)(?:\.(?:url|secureUrl))?))$/,
    'Metadata links',
    url,
  ],
  [/^metadata\.authors\.url$/, 'Author profile link', url],
  [/^metadata\.icons\.(?:icon|apple)\.url$/, 'Icon links', url],
  [/^metadata\.icons\.(?:icon|apple)\.type$/, 'Icon MIME type', mime],
  [/^metadata\.icons\.(?:icon|apple)\.sizes$/, 'Icon sizes', iconSizes],
  [
    /^metadata\.(?:openGraph|twitter)\.(?:images|videos|audio)\.(?:width|height)$/,
    'Media dimensions',
    digits,
  ],
  [/^metadata\.(?:openGraph|twitter)\.(?:images|videos|audio)\.type$/, 'Media MIME type', mime],
  [/^metadata\.openGraph\.type$/, 'Open Graph object type', oneOf('website')],
  [
    /^metadata\.openGraph\.(?:locale|alternateLocale)$/,
    'Open Graph locale code',
    openGraphLanguages,
  ],
  [
    /^metadata\.twitter\.card$/,
    'Twitter card type',
    oneOf('summary', 'summary_large_image', 'app', 'player'),
  ],
  [/^metadata\.twitter\.(?:siteId|creatorId)$/, 'Twitter account identifier', digits],
  [
    /^metadata\.robots(?:\.googleBot)?\.(?:index|follow)$/,
    'Robots index/follow flags',
    oneOf('true', 'false'),
  ],
  [/^meta\.content\.robots$/, 'Robots directives in exported HTML', robots],
  [/^viewport\.themeColor$/, 'Theme color from the layout viewport export', color],
  [
    /^(?:viewport\.colorScheme|meta\.content\.color-scheme)$/,
    'Browser color scheme',
    // `dark light` is what a v7 page says: it follows the system (lib/seo.ts).
    oneOf('dark', 'light', 'dark light'),
  ],
  [
    /^meta\.content\.viewport$/,
    'Responsive viewport directive',
    oneOf('width=device-width, initial-scale=1'),
  ],
  [
    /^meta\.content\.refresh$/,
    'Redirect delay and target',
    (value) => /^0;\s*url=/i.test(value) && url(value.slice(value.indexOf('=') + 1)),
  ],
  [/^meta\.content\.theme-color$/, 'Browser theme color', color],
  [
    /^meta\.attr\.media$/,
    'Colour scheme each theme-color tag applies to',
    oneOf('(prefers-color-scheme: dark)', '(prefers-color-scheme: light)'),
  ],
  [
    /^meta\.content\.(?:og:(?:url|(?:image|video|audio)(?::(?:url|secure_url))?)|twitter:image)$/,
    'Social media link in HTML',
    url,
  ],
  [
    /^meta\.content\.(?:og:(?:image|video|audio)|twitter:image):(?:width|height)$/,
    'Social media dimensions in HTML',
    digits,
  ],
  [/^meta\.content\.og:(?:image|video|audio):type$/, 'Social media MIME type in HTML', mime],
  [/^meta\.content\.og:type$/, 'Open Graph object type in HTML', oneOf('website')],
  [
    /^meta\.content\.og:locale(?::alternate)?$/,
    'Open Graph locale code in HTML',
    openGraphLanguages,
  ],
  [
    /^meta\.content\.twitter:card$/,
    'Twitter card type in HTML',
    oneOf('summary', 'summary_large_image', 'app', 'player'),
  ],
  [/^meta\.content\.twitter:(?:site|creator):id$/, 'Twitter identifier in HTML', digits],
  [
    /^meta\.attr\.(?:name|property|http-equiv|itemprop)$/,
    'Metadata tag key',
    (value) => /^[\w:-]+$/.test(value),
  ],
  [/^meta\.attr\.charset$/, 'HTML character encoding', oneOf('utf-8')],
  [
    /^link\.rel$/,
    'HTML link relation tokens',
    (value) => /^[a-z][\w-]*(?:\s+[a-z][\w-]*)*$/i.test(value),
  ],
  [/^link\.href$/, 'HTML link destination', url],
  [/^link\.hreflang$/, 'Language of an alternate page', alternateLanguages],
  [/^link\.sizes$/, 'Exported icon sizes', iconSizes],
  [/^link\.type$/, 'Linked resource MIME type', (value) => mime(value) || value === 'text/css'],
  [/^link\.as$/, 'Preload resource type', oneOf('script', 'style', 'font', 'image')],
  [/^link\.crossorigin$/, 'Fetch credentials mode', oneOf('', 'anonymous', 'use-credentials')],
  [/^link\.fetchpriority$/, 'Fetch priority', oneOf('auto', 'low', 'high')],
  [/^link\.data-precedence$/, 'React stylesheet ordering marker', oneOf('next')],
  [/^manifest\.(?:start_url|scope|id|icons\.src)$/, 'Manifest paths', url],
  [
    /^manifest\.display$/,
    'Manifest display mode',
    oneOf('browser', 'standalone', 'minimal-ui', 'fullscreen'),
  ],
  [/^manifest\.(?:background_color|theme_color)$/, 'Manifest colors', color],
  [/^manifest\.icons\.sizes$/, 'Manifest icon sizes', iconSizes],
  [/^manifest\.icons\.type$/, 'Manifest icon MIME type', mime],
  [/^manifest\.icons\.purpose$/, 'Manifest icon purpose', oneOf('any', 'maskable', 'monochrome')],
  [/^(?:llms\.link|html\.link)$/, 'Crawler and moved page link destinations', url],
  [/^html\.separator$/, 'Punctuation between text nodes', oneOf('.')],
  [/^html\.lang$/, 'Document language code', languages],
];

export function isTechnical(field: string, value: string): boolean {
  const rule = technicalFields.find(([fieldPattern]) => fieldPattern.test(field));
  if (!rule) return false;
  const [, reason, validate] = rule;
  if (!validate(value)) throw new Error(`${field} (${reason}): ${JSON.stringify(value)}`);
  return true;
}
