import { clips as allClips, items, panel, pick, tree, type Clip, type Item } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import { fold, rank, score } from '@/lib/ranker';

export type PanelRow = {
  key: string;
  name: string;
  matches: number[];
  icon: string;
  sub: string;
  hint: string;
  clip?: Clip & { index: number };
};
export type Section = { title: string | null; rows: PanelRow[] };
export type PanelContent = {
  sections: Section[];
  message: { title: string; text: string } | null;
  /** Every row in display order, for arrow-key selection. */
  flat: PanelRow[];
};
export type Mode = 'search' | 'clip';
export type ClipFilter = 'all' | 'text' | 'link';

const p = (key: keyof typeof panel, locale: Locale): string => pick(panel[key], locale);

function finish(sections: Section[], message: PanelContent['message']): PanelContent {
  return { sections, message, flat: sections.flatMap((s) => s.rows) };
}

function itemRow(item: Item, matches: number[], hint = ''): PanelRow {
  return {
    key: `${item.kind}:${item.name}`,
    name: item.name,
    matches,
    icon: item.icon,
    sub: item.sub,
    hint,
  };
}
const byName = (name: string): Item => items.find((i) => i.name === name) as Item;

/** A path query such as `~/Documents/q4`: list that one folder and filter by what follows. */
export function pathContent(raw: string, locale: Locale): PanelContent {
  const trimmed = raw.trim();
  const cut = trimmed.lastIndexOf('/') + 1;
  let dir = trimmed.slice(0, cut);
  if (dir === '' || dir === '/') dir = '~/';
  const entries = tree[dir];
  if (!entries)
    return finish([], { title: p('noFolder', locale), text: p('noFolderHint', locale) });
  const filter = fold(trimmed.slice(cut));
  const rows: { row: PanelRow; tier: number; rank: number }[] = [];
  for (const name of entries) {
    const s = filter ? score(name, filter) : { tier: 0, rank: 0, matches: [] as number[] };
    if (!s) continue;
    const folder = name.endsWith('/');
    rows.push({
      tier: s.tier,
      rank: s.rank,
      row: {
        key: `path:${dir}${name}`,
        name,
        matches: filter ? s.matches : [],
        icon: folder ? 'Fo' : 'Md',
        sub: folder ? p('folder', locale) : dir,
        hint: '',
      },
    });
  }
  if (filter) rows.sort((a, b) => b.tier - a.tier || a.rank - b.rank);
  const list = rows.slice(0, 5).map((r) => r.row);
  if (list.length === 0) {
    return finish([{ title: dir, rows: [] }], {
      title: p('emptyFolder', locale),
      text:
        locale === 'pl'
          ? `W ${dir} nic nie pasuje do „${trimmed.slice(cut)}”.`
          : `Nothing in ${dir} matches “${trimmed.slice(cut)}”.`,
    });
  }
  return finish([{ title: dir, rows: list }], null);
}

/** The launcher's default list: three suggestions and two recent files. */
export function emptyContent(locale: Locale): PanelContent {
  const suggested = ['Lintel', 'Notes', 'Terminal'].map((n, i) =>
    itemRow(byName(n), [], `⌘${i + 1}`),
  );
  const recent = ['lint-rules.md', 'Q4 roadmap.pdf'].map((n) => itemRow(byName(n), []));
  return finish(
    [
      { title: p('suggested', locale), rows: suggested },
      { title: p('recent', locale), rows: recent },
    ],
    null,
  );
}

export function searchContent(query: string, locale: Locale): PanelContent {
  const trimmed = query.trim();
  if (!trimmed) return emptyContent(locale);
  if (trimmed.startsWith('/') || trimmed.startsWith('~')) return pathContent(query, locale);
  const ranked = rank(items, trimmed, (i) => i.name);
  const sections: Section[] = [];
  for (const kind of ['app', 'file'] as const) {
    const group = ranked.filter((r) => r.item.kind === kind).slice(0, kind === 'app' ? 5 : 4);
    if (group.length === 0) continue;
    sections.push({
      title: p(kind === 'app' ? 'applications' : 'files', locale),
      rows: group.map((r) => itemRow(r.item, r.score.matches)),
    });
  }
  if (sections.length === 0) {
    return finish([], {
      title: p('noResults', locale).replace('{q}', trimmed),
      text: p('checkSpelling', locale),
    });
  }
  return finish(sections, null);
}

/** The "find files" tile: files only, five rows, recent files for an empty query. */
export function filesTileContent(
  query: string,
  mode: 'files' | 'paths',
  locale: Locale,
): PanelContent {
  if (mode === 'paths') return pathContent(query || '~/', locale);
  const trimmed = query.trim();
  const title = trimmed ? p('files', locale) : p('recent', locale);
  if (!trimmed) {
    const files = items.filter((i) => i.kind === 'file').slice(0, 5);
    return finish([{ title, rows: files.map((f) => itemRow(f, [])) }], null);
  }
  const ranked = rank(
    items.filter((i) => i.kind === 'file'),
    trimmed,
    (i) => i.name,
  ).slice(0, 5);
  if (ranked.length === 0) {
    return finish([{ title, rows: [] }], {
      title: p('nothingHere', locale),
      text: p('filenamesOnly', locale),
    });
  }
  return finish([{ title, rows: ranked.map((r) => itemRow(r.item, r.score.matches)) }], null);
}

export function clipContent(
  filter: ClipFilter,
  query: string,
  gone: ReadonlySet<number>,
  locale: Locale,
): PanelContent {
  const q = fold(query.trim());
  const rows: PanelRow[] = [];
  allClips.forEach((clip, index) => {
    if (gone.has(index)) return;
    if (filter !== 'all' && clip.type !== filter) return;
    if (q && !fold(clip.value).includes(q)) return;
    rows.push({
      key: `clip:${index}`,
      name: clip.value,
      matches: [],
      icon: clip.type === 'link' ? 'Ch' : 'Nt',
      sub: clip.app,
      hint: pick(clip.ago, locale),
      clip: { ...clip, index },
    });
  });
  if (rows.length === 0) {
    return finish([], { title: p('noClip', locale), text: p('noClipHint', locale) });
  }
  return finish([{ title: null, rows }], null);
}

export function resultsAnnouncement(count: number, locale: Locale): string {
  if (count === 0) return p('resultsNone', locale);
  return p(count === 1 ? 'resultsOne' : 'resultsMany', locale).replace('{n}', String(count));
}
