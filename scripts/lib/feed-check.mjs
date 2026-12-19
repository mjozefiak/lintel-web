// A read-only check that an update feed belongs to the release it is served for. The feed is signed
// by the app's release process and published byte for byte: this module only READS a decoded copy
// of the bytes (it never changes, re-encodes or returns them), and throws when the feed does not
// announce the release whose asset it is.
//
// The feed of the app (`scripts/make-appcast.sh` of the app repository) has one Sparkle `<item>`
// per channel (the release's own, plus the previous feed's item for the other channel):
//   <item> ... <sparkle:version>338</sparkle:version>
//              <sparkle:shortVersionString>0.1.0-beta.2</sparkle:shortVersionString> ...
//     <enclosure url=".../releases/download/v0.1.0-beta.2/Lintel.dmg" length="19046100" ... />
// `sparkle:version` is the app's build number: nothing in the release data predicts it, so it is
// only required to be there. The version string, the enclosure URL and the length are compared.
import { ReleaseError } from './errors.mjs';
import { isReleaseUrl } from './releases.mjs';

const SPARKLE_NS = 'http://www.andymatuschak.org/xml-namespaces/sparkle';
const NAME = '[A-Za-z_][\\w.:-]*';
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** @param {string} text */
function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);/g, (match, body) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff))
        return String.fromCodePoint(code);
    } else if (Object.hasOwn(ENTITIES, body)) return ENTITIES[body];
    throw new Error(`unknown entity ${match}`);
  });
}

/** @typedef {{ name: string, attrs: Record<string, string>, children: XmlElement[], text: string }} XmlElement */

/**
 * The element tree of an XML document: `{ name, attrs, children, text }`. Strict about nesting,
 * quoting and entities; refuses a DOCTYPE (no entity tricks) and anything but one root element.
 * @param {string} xml
 * @returns {XmlElement}
 */
export function parseXml(xml) {
  /** @type {XmlElement} */
  const root = { name: '#document', attrs: {}, children: [], text: '' };
  const stack = [root];
  const token = new RegExp(
    `<!--[\\s\\S]*?-->|<\\?[\\s\\S]*?\\?>|<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|<!DOCTYPE|<(/?)(${NAME})((?:\\s+${NAME}\\s*=\\s*(?:"[^"<]*"|'[^'<]*'))*)\\s*(/?)>|<|[^<]+`,
    'gy',
  );
  let at = 0;
  const here = () => stack[stack.length - 1];
  while (at < xml.length) {
    token.lastIndex = at;
    const match = token.exec(xml);
    if (!match) break;
    at = token.lastIndex;
    const [whole, cdata, closing, name, attributes, selfClosing] = match;
    if (whole.startsWith('<!--') || whole.startsWith('<?')) continue;
    if (whole === '<!DOCTYPE') throw new Error('it has a DOCTYPE');
    if (cdata !== undefined) here().text += cdata;
    else if (name !== undefined) {
      if (closing) {
        if (stack.length < 2 || here().name !== name)
          throw new Error(`</${name}> does not close ${here().name}`);
        stack.pop();
      } else {
        /** @type {Record<string, string>} */
        const attrs = {};
        for (const [, key, double, single] of attributes.matchAll(
          new RegExp(`(${NAME})\\s*=\\s*(?:"([^"<]*)"|'([^'<]*)')`, 'g'),
        )) {
          if (Object.hasOwn(attrs, key)) throw new Error(`${key} is given twice on <${name}>`);
          attrs[key] = decodeEntities(double ?? single);
        }
        const element = { name, attrs, children: [], text: '' };
        here().children.push(element);
        if (!selfClosing) stack.push(element);
      }
    } else if (whole === '<') throw new Error('a "<" starts no tag');
    else {
      if (stack.length === 1 && whole.trim() !== '')
        throw new Error('there is text outside the root element');
      here().text += decodeEntities(whole);
    }
  }
  if (at < xml.length) throw new Error('a "<" starts no tag');
  if (stack.length !== 1) throw new Error(`<${here().name}> is never closed`);
  if (root.children.length !== 1) throw new Error('there is not exactly one root element');
  return /** @type {XmlElement} */ (root.children[0]);
}

/**
 * The Sparkle items of a feed: `{ version, shortVersion, url, length }` each (a missing one is
 * `undefined`). Both the element and the enclosure-attribute forms of Sparkle are read.
 * @param {Buffer | Uint8Array} bytes
 */
export function readFeedItems(bytes) {
  let xml;
  try {
    xml = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('it is not UTF-8');
  }
  xml = xml.replace(/^\uFEFF/, '');
  const declared = xml.match(/^<\?xml[^>]*\sencoding\s*=\s*["']([^"']+)["']/)?.[1];
  if (declared && !/^utf-?8$/i.test(declared))
    throw new Error(`it declares the encoding ${declared}, not UTF-8`);
  const rss = parseXml(xml);
  if (rss.name !== 'rss' || rss.attrs['xmlns:sparkle'] !== SPARKLE_NS)
    throw new Error('it is not an <rss> feed that declares the Sparkle namespace');
  const channels = rss.children.filter((child) => child.name === 'channel');
  if (channels.length !== 1) throw new Error(`it has ${channels.length} <channel> elements, not 1`);
  const text = (element, name) => {
    const found = element.children.filter((child) => child.name === name);
    if (found.length > 1) throw new Error(`an item has ${found.length} <${name}> elements`);
    return found[0]?.text.trim();
  };
  return channels[0].children
    .filter((child) => child.name === 'item')
    .map((item) => {
      const enclosures = item.children.filter((child) => child.name === 'enclosure');
      if (enclosures.length > 1) throw new Error('an item has more than one <enclosure>');
      const enclosure = enclosures[0]?.attrs ?? {};
      const pick = (name) => {
        const element = text(item, `sparkle:${name}`);
        const attribute = enclosure[`sparkle:${name}`];
        if (element !== undefined && attribute !== undefined && element !== attribute)
          throw new Error(
            `an item has a sparkle:${name} that differs between element and enclosure`,
          );
        return element ?? attribute;
      };
      return {
        version: pick('version'),
        shortVersion: pick('shortVersionString'),
        url: enclosure.url,
        length: enclosure.length,
      };
    });
}

/**
 * Throws a `bad-feed` error unless the feed in `bytes` has exactly one item for `release` and that
 * item points at the DMG of `release` with the length GitHub reports for it. The `release` is the
 * one the feed was downloaded from, so this holds for a feed of the download release and for an
 * older one alike. Nothing is returned and the bytes are never touched.
 * @param {Buffer | Uint8Array} bytes
 * @param {Record<string, any>} release
 * @param {string} repo
 */
export function checkFeedContent(bytes, release, repo) {
  const label = `appcast.xml of ${release.tag_name}`;
  const fail = (reason) => {
    throw new ReleaseError('bad-feed', `${label} ${reason}`);
  };
  let items;
  try {
    items = readFeedItems(bytes);
  } catch (error) {
    return fail(`cannot be read: ${error.message}`);
  }
  const version = release.tag_name.replace(/^v/, '');
  const own = items.filter((item) => item.shortVersion === version);
  if (own.length !== 1) {
    const found = items.map((item) => item.shortVersion ?? 'no version').join(', ') || 'no items';
    return fail(
      `has ${own.length} items for ${version}, not 1 (the feed has: ${found}): it is the feed of another release`,
    );
  }
  const [item] = own;
  if (!/^\d+$/.test(item.version ?? ''))
    return fail(`has an item for ${version} whose sparkle:version is not a build number`);
  const dmgs = (release.assets ?? []).filter((asset) => asset.name.endsWith('.dmg'));
  const dmg = dmgs.find((asset) =>
    isReleaseUrl(item.url, repo, 'download', release.tag_name, asset.name),
  );
  if (!dmg && (dmgs.length > 0 || !isDmgUrl(item.url, repo, release.tag_name)))
    return fail(
      `has an item for ${version} whose enclosure url ${JSON.stringify(String(item.url).slice(0, 80))} is not the DMG of ${release.tag_name} in ${repo}`,
    );
  if (dmg && item.length !== String(dmg.size))
    return fail(
      `has an item for ${version} with length ${JSON.stringify(item.length)}, but ${dmg.name} is ${dmg.size} bytes`,
    );
}

/** A DMG of this release when the release lists none to compare with (an older one the feed came from). */
function isDmgUrl(url, repo, tag) {
  try {
    const name = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '');
    return name.endsWith('.dmg') && isReleaseUrl(url, repo, 'download', tag, name);
  } catch {
    return false;
  }
}
