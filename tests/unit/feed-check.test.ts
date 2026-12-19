import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkFeedContent, parseXml, readFeedItems } from '../../scripts/lib/feed-check.mjs';

// The read-only check that an `appcast.xml` announces the release it is served for (BC §2, M4 of
// the review of bbca97f). It is a pure function of the feed bytes and the release it comes from,
// so it holds for the feed of the download release and, with an older rule, for an older one.

const real = (tag: string) =>
  readFileSync(new URL(`../fixtures/releases/${tag}/appcast.xml`, import.meta.url));
const BETA1 = 'v0.1.0-beta.1';
const BETA2 = 'v0.1.0-beta.2';
const REPO = 'mjozefiak/lintel';
const SPARKLE = 'xmlns:sparkle="http://www.andymatuschak.org/xml-namespaces/sparkle"';
const dmgUrl = (tag: string, name = 'Lintel.dmg') =>
  `https://github.com/${REPO}/releases/download/${tag}/${name}`;
const asset = (tag: string, name: string, size: number) => ({
  name,
  size,
  state: 'uploaded',
  browser_download_url: dmgUrl(tag, name),
});
/** A release as the lookup holds it: the DMG sizes are the real ones. */
const release = (tag: string, assets?: unknown[]) => ({
  tag_name: tag,
  assets: assets ?? [
    asset(tag, 'Lintel.dmg', tag === BETA1 ? 18791971 : 19046100),
    asset(tag, 'Lintel.dmg.sha256', 77),
  ],
});

/** A feed of the given items, each `[version, build, url, length]`, in the element form. */
const feed = (items: [string, string, string, string][], head = '') =>
  Buffer.from(
    `<?xml version="1.0" encoding="utf-8"?>\n<rss version="2.0" ${SPARKLE}>${head}<channel>` +
      items
        .map(
          ([version, build, url, length]) =>
            `<item><sparkle:version>${build}</sparkle:version><sparkle:shortVersionString>${version}</sparkle:shortVersionString>` +
            `<enclosure url="${url}" length="${length}" type="application/x-apple-diskimage"/></item>`,
        )
        .join('') +
      `</channel></rss>\n<!-- sparkle-signatures: edSignature: abc+/== -->`,
  );
const good = (tag = BETA2, length = '19046100') =>
  feed([[tag.slice(1), '338', dmgUrl(tag), length]]);

describe('the real feeds of the releases that exist', () => {
  it.each([
    [BETA1, '255', '18791971'],
    [BETA2, '338', '19046100'],
  ])('%s is read as one item with its own version, DMG URL and length', (tag, build, length) => {
    expect(readFeedItems(real(tag))).toEqual([
      { version: build, shortVersion: tag.slice(1), url: dmgUrl(tag), length },
    ]);
  });

  it.each([BETA1, BETA2])('%s passes against its own release, and only against it', (tag) => {
    const other = tag === BETA1 ? BETA2 : BETA1;
    expect(() => checkFeedContent(real(tag), release(tag), REPO)).not.toThrow();
    expect(() => checkFeedContent(real(tag), release(other), REPO)).toThrow(
      new RegExp(
        `appcast\\.xml of ${other.replace(/\./g, '\\.')} has 0 items for ${other.slice(1).replace(/\./g, '\\.')}`,
      ),
    );
  });

  it('does not change the bytes it is given', () => {
    for (const tag of [BETA1, BETA2]) {
      const bytes = Buffer.from(real(tag));
      checkFeedContent(bytes, release(tag), REPO);
      expect(Buffer.compare(bytes, real(tag))).toBe(0);
    }
  });
});

describe('what a feed must say about its release', () => {
  const mismatch: [title: string, bytes: Buffer, message: RegExp][] = [
    [
      'the version of another release',
      feed([['0.1.0-beta.1', '255', dmgUrl(BETA2), '19046100']]),
      /has 0 items for 0\.1\.0-beta\.2, not 1 \(the feed has: 0\.1\.0-beta\.1\)/,
    ],
    [
      'no item at all',
      feed([]),
      /has 0 items for 0\.1\.0-beta\.2, not 1 \(the feed has: no items\)/,
    ],
    [
      'two items for the same version',
      feed([
        ['0.1.0-beta.2', '338', dmgUrl(BETA2), '19046100'],
        ['0.1.0-beta.2', '339', dmgUrl(BETA2), '19046100'],
      ]),
      /has 2 items for 0\.1\.0-beta\.2, not 1/,
    ],
    [
      'the DMG of another release',
      feed([['0.1.0-beta.2', '338', dmgUrl(BETA1), '19046100']]),
      /whose enclosure url "[^"]*v0\.1\.0-beta\.1\/Lintel\.dmg" is not the DMG of v0\.1\.0-beta\.2/,
    ],
    [
      'another file of the release',
      feed([['0.1.0-beta.2', '338', dmgUrl(BETA2, 'Other.dmg'), '19046100']]),
      /enclosure url .* is not the DMG of v0\.1\.0-beta\.2/,
    ],
    [
      'another repository',
      feed([
        ['0.1.0-beta.2', '338', dmgUrl(BETA2).replace('mjozefiak', 'someone-else'), '19046100'],
      ]),
      /enclosure url .* is not the DMG of v0\.1\.0-beta\.2 in mjozefiak\/lintel/,
    ],
    [
      'a url with a query',
      feed([['0.1.0-beta.2', '338', `${dmgUrl(BETA2)}?x=1`, '19046100']]),
      /enclosure url .* is not the DMG/,
    ],
    [
      'a length that is not the DMG size',
      feed([['0.1.0-beta.2', '338', dmgUrl(BETA2), '19046101']]),
      /length "19046101", but Lintel\.dmg is 19046100 bytes/,
    ],
    [
      'a length with a space or a sign',
      feed([['0.1.0-beta.2', '338', dmgUrl(BETA2), ' 19046100']]),
      /length " 19046100", but Lintel\.dmg is 19046100 bytes/,
    ],
    [
      'no length',
      Buffer.from(good().toString().replace(' length="19046100"', '')),
      /length undefined, but Lintel\.dmg is 19046100 bytes/,
    ],
    [
      'a build number that is not a number',
      feed([['0.1.0-beta.2', 'x', dmgUrl(BETA2), '19046100']]),
      /sparkle:version is not a build number/,
    ],
    [
      'no build number',
      Buffer.from(good().toString().replace('<sparkle:version>338</sparkle:version>', '')),
      /sparkle:version is not a build number/,
    ],
    [
      'no enclosure',
      Buffer.from(
        good()
          .toString()
          .replace(/<enclosure[^>]*>/, ''),
      ),
      /enclosure url "undefined" is not the DMG/,
    ],
    ['an empty file', Buffer.alloc(0), /cannot be read: there is not exactly one root element/],
    [
      'text that is not XML',
      Buffer.from('not a feed'),
      /cannot be read: there is text outside the root element/,
    ],
    [
      'XML that is not an rss feed',
      Buffer.from(`<feed ${SPARKLE}></feed>`),
      /cannot be read: it is not an <rss> feed that declares the Sparkle namespace/,
    ],
    [
      'a feed without the Sparkle namespace',
      Buffer.from(good().toString().replace(SPARKLE, '')),
      /cannot be read: it is not an <rss> feed that declares the Sparkle namespace/,
    ],
    ['a truncated feed', good().subarray(0, 200), /cannot be read: a "<" starts no tag/],
    [
      'mismatched tags',
      Buffer.from(good().toString().replace('</channel>', '</chanel>')),
      /cannot be read: <\/chanel> does not close channel/,
    ],
    [
      'a DOCTYPE',
      Buffer.from(good().toString().replace('<rss', '<!DOCTYPE rss [<!ENTITY a "b">]><rss')),
      /cannot be read: it has a DOCTYPE/,
    ],
    [
      'bytes that are not UTF-8',
      Buffer.concat([good(), Buffer.from([0xff])]),
      /cannot be read: it is not UTF-8/,
    ],
    [
      'another declared encoding',
      Buffer.from(good().toString().replace('utf-8', 'iso-8859-1')),
      /cannot be read: it declares the encoding iso-8859-1, not UTF-8/,
    ],
    [
      'an unknown entity',
      Buffer.from(good().toString().replace('Lintel.dmg"', 'Lintel.dmg&nope;"')),
      /cannot be read: unknown entity &nope;/,
    ],
  ];

  it.each(mismatch)('refuses %s', (_title, bytes, message) => {
    expect(() => checkFeedContent(bytes, release(BETA2), REPO)).toThrow(message);
  });

  it('names the release in the error, which is a bad-feed error', () => {
    try {
      checkFeedContent(feed([]), release(BETA2), REPO);
      expect.unreachable();
    } catch (error) {
      expect(String((error as Error).message)).toMatch(
        /^bad-feed: appcast\.xml of v0\.1\.0-beta\.2 /,
      );
    }
  });

  const accepted: [title: string, bytes: Buffer, over?: unknown][] = [
    [
      'the item of the other channel next to its own',
      feed([
        ['0.1.0', '300', dmgUrl('v0.1.0'), '1'],
        ['0.1.0-beta.2', '338', dmgUrl(BETA2), '19046100'],
      ]),
    ],
    [
      'a newer item of the other channel (builds are not ordered by channel)',
      feed([
        ['0.1.0-beta.2', '338', dmgUrl(BETA2), '19046100'],
        ['9.9.9', '9999', dmgUrl('v9.9.9'), '5'],
      ]),
    ],
    [
      'the version and the build as enclosure attributes',
      Buffer.from(
        `<rss ${SPARKLE}><channel><item><enclosure url="${dmgUrl(BETA2)}" length="19046100" sparkle:version="338" sparkle:shortVersionString="0.1.0-beta.2"/></item></channel></rss>`,
      ),
    ],
    [
      'a url with percent escapes and entities',
      feed([['0.1.0-beta.2', '338', dmgUrl(BETA2).replace('beta.2/', 'beta%2E2/'), '19046100']]),
    ],
    [
      'the repository in another case',
      feed([['0.1.0-beta.2', '338', dmgUrl(BETA2).replace('mjozefiak', 'MJozefiak'), '19046100']]),
    ],
    [
      'a byte order mark, CRLF, CDATA and comments',
      Buffer.concat([
        Buffer.from([0xef, 0xbb, 0xbf]),
        Buffer.from(
          good().toString().replace(/\n/g, '\r\n').replace('<channel>', '<!-- c --><channel>'),
        ),
      ]),
    ],
    [
      'a description with entities, markup in CDATA and an apostrophe in an attribute',
      Buffer.from(
        good()
          .toString()
          .replace(
            '<item>',
            "<item><title>Tom &amp; Jerry &#x41;</title><description><![CDATA[<b>x</b>]]></description><link a='it\"s'/>",
          ),
      ),
    ],
  ];
  it.each(accepted)('accepts %s', (_title, bytes) => {
    expect(() => checkFeedContent(bytes, release(BETA2), REPO)).not.toThrow();
  });
});

describe('the release a feed comes from, which need not be the one offered for download', () => {
  it('compares an older release feed with that release, not with a newer one', () => {
    // Taken from beta.1 (as a rule that falls back to an older feed does): it must name beta.1.
    expect(() => checkFeedContent(real(BETA1), release(BETA1), REPO)).not.toThrow();
    expect(() => checkFeedContent(real(BETA1), release(BETA2), REPO)).toThrow(/has 0 items/);
  });

  it('takes the DMG from the release it is checked against', () => {
    const named = release(BETA2, [asset(BETA2, 'Lintel-2.dmg', 19046100)]);
    expect(() => checkFeedContent(real(BETA2), named, REPO)).toThrow(/is not the DMG/);
    const bytes = feed([['0.1.0-beta.2', '338', dmgUrl(BETA2, 'Lintel-2.dmg'), '19046100']]);
    expect(() => checkFeedContent(bytes, named, REPO)).not.toThrow();
  });

  it('with no DMG listed, still wants a .dmg of this release (and cannot compare a length)', () => {
    const none = release(BETA2, []);
    expect(() => checkFeedContent(real(BETA2), none, REPO)).not.toThrow();
    const wrongTag = feed([['0.1.0-beta.2', '338', dmgUrl(BETA1), '1']]);
    expect(() => checkFeedContent(wrongTag, none, REPO)).toThrow(/is not the DMG/);
    const notDmg = feed([['0.1.0-beta.2', '338', dmgUrl(BETA2, 'Lintel.zip'), '1']]);
    expect(() => checkFeedContent(notDmg, none, REPO)).toThrow(/is not the DMG/);
  });

  it('compares the length with the DMG the url names when the release has several', () => {
    const two = release(BETA2, [asset(BETA2, 'Lintel.dmg', 19046100), asset(BETA2, 'Old.dmg', 5)]);
    expect(() => checkFeedContent(real(BETA2), two, REPO)).not.toThrow();
    const old = feed([['0.1.0-beta.2', '338', dmgUrl(BETA2, 'Old.dmg'), '19046100']]);
    expect(() => checkFeedContent(old, two, REPO)).toThrow(/length "19046100", but Old\.dmg is 5/);
  });
});

describe('the XML reader', () => {
  it('builds the tree of a document', () => {
    const root = parseXml('<?xml version="1.0"?><a x="1" y=\'2\'><b>t&lt;</b><c/><!-- n --></a>');
    expect(root).toMatchObject({ name: 'a', attrs: { x: '1', y: '2' } });
    expect(root.children.map((c: { name: string; text: string }) => [c.name, c.text])).toEqual([
      ['b', 't<'],
      ['c', ''],
    ]);
  });

  it.each([
    ['a second root', '<a/><b/>', /there is not exactly one root element/],
    ['text after the root', '<a/>x', /there is text outside the root element/],
    ['an attribute given twice', '<a x="1" x="2"/>', /x is given twice on <a>/],
    ['an attribute without quotes', '<a x=1/>', /a "<" starts no tag/],
    ['a lone <', '<a>1 < 2</a>', /a "<" starts no tag/],
    ['a closing tag that closes nothing', '</a>', /does not close #document/],
    ['an element left open', '<a><b></b>', /<a> is never closed/],
    ['a character reference to nothing', '<a>&#0;</a>', /unknown entity &#0;/],
    ['a surrogate character reference', '<a>&#xD800;</a>', /unknown entity/],
  ])('refuses %s', (_title, xml, message) => {
    expect(() => parseXml(xml)).toThrow(message);
  });

  it('reads a feed whose item has the same field in element and enclosure only when they agree', () => {
    const body = (attr: string) =>
      `<rss ${SPARKLE}><channel><item><sparkle:version>1</sparkle:version><enclosure sparkle:version="${attr}" url="u" length="1"/></item></channel></rss>`;
    expect(readFeedItems(Buffer.from(body('1')))[0]?.version).toBe('1');
    expect(() => readFeedItems(Buffer.from(body('2')))).toThrow(
      /differs between element and enclosure/,
    );
  });

  it.each([
    [
      'two <channel> elements',
      `<rss ${SPARKLE}><channel/><channel/></rss>`,
      /it has 2 <channel> elements, not 1/,
    ],
    [
      'two version elements in one item',
      `<rss ${SPARKLE}><channel><item><sparkle:version>1</sparkle:version><sparkle:version>2</sparkle:version></item></channel></rss>`,
      /an item has 2 <sparkle:version> elements/,
    ],
    [
      'two enclosures in one item',
      `<rss ${SPARKLE}><channel><item><enclosure/><enclosure/></item></channel></rss>`,
      /an item has more than one <enclosure>/,
    ],
  ])('refuses %s', (_title, xml, message) => {
    expect(() => readFeedItems(Buffer.from(xml))).toThrow(message);
  });
});
