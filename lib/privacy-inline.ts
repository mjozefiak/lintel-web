export type Inline =
  | { k: 'text'; v: string }
  | { k: 'b'; v: string }
  | { k: 'code'; v: string }
  | { k: 'a'; v: string; href: string };

const TOKEN = /\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;

/** Splits one line of the privacy text (a small markdown subset) into plain, typed pieces. */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push({ k: 'text', v: text.slice(last, m.index) });
    if (m[1] !== undefined && m[2] !== undefined) out.push({ k: 'a', v: m[1], href: m[2] });
    else if (m[3] !== undefined) out.push({ k: 'b', v: m[3] });
    else if (m[4] !== undefined) out.push({ k: 'code', v: m[4] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ k: 'text', v: text.slice(last) });
  return out;
}

/** The text a reader sees: the same pieces with the markup removed. */
export function plainText(text: string): string {
  return parseInline(text)
    .map((piece) => piece.v)
    .join('');
}
