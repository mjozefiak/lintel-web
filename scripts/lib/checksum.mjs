// The one reader of a `.dmg.sha256` file, shared by the lookup (which stops a strict build on a bad
// file) and the install section (which shows the hash). BC §2.

// `shasum -a 256 Lintel.dmg` prints "<64 hex><space><space or *><name>", one line per file.
const ENTRY = /^([0-9a-fA-F]{64}) [ *](.+)$/;

/**
 * The SHA-256 the file gives for `fileName`, or why it gives none. The name must match exactly
 * (no path, no other case), there must be exactly one entry for it, and every line that is not
 * blank must be an entry, so a file nobody can read in full is never half trusted. Entries for
 * other files are allowed and ignored.
 * @param {string} text
 * @param {string} fileName
 * @returns {{ sha256: string } | { problem: string }}
 */
export function readChecksum(text, fileName) {
  const found = [];
  for (const [index, raw] of text.split('\n').entries()) {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    if (line.trim() === '') continue;
    const entry = ENTRY.exec(line);
    if (!entry) return { problem: `line ${index + 1} is not shasum output` };
    if (entry[2] === fileName) found.push(entry[1].toLowerCase());
  }
  if (found.length === 0) return { problem: 'it has no entry for the DMG' };
  if (found.length > 1) return { problem: 'it has more than one entry for the DMG' };
  return { sha256: found[0] };
}

/**
 * The lowercase SHA-256 of `fileName` in `shasum -a 256` output, or `null`.
 * @param {string} text
 * @param {string} fileName
 */
export function parseChecksum(text, fileName) {
  const result = readChecksum(text, fileName);
  return 'sha256' in result ? result.sha256 : null;
}
