/**
 * A minimal update feed in the shape the app publishes (one Sparkle item with the version, the
 * build number and an enclosure that names the DMG of the release), for tests whose feed bytes
 * must pass `checkFeedContent` (BC §2). The text outside the item is a marker for what the test
 * wants to tell feeds apart by.
 */
export function sparkleFeed(
  tag: string,
  {
    repo = 'o/r',
    dmg = 'Lintel.dmg',
    length = 4096,
    build = 100,
    note = '',
  }: { repo?: string; dmg?: string; length?: number; build?: number; note?: string } = {},
): Buffer {
  const version = tag.replace(/^v/, '');
  return Buffer.from(
    `<?xml version="1.0" encoding="utf-8"?>\n` +
      `<rss version="2.0" xmlns:sparkle="http://www.andymatuschak.org/xml-namespaces/sparkle">\n` +
      `  <channel>\n    <title>Lintel</title>\n    <item>\n      <title>Lintel ${version}</title>\n` +
      `      <sparkle:version>${build}</sparkle:version>\n` +
      `      <sparkle:shortVersionString>${version}</sparkle:shortVersionString>\n` +
      `      <enclosure url="https://github.com/${repo}/releases/download/${tag}/${dmg}" length="${length}" type="application/x-apple-diskimage" />\n` +
      `    </item>\n  </channel>\n</rss>\n<!-- feed of ${tag}${note} -->\n`,
  );
}
