export type EvidenceContext = {
  /** Tags confirmed by release metadata. A Git tag alone does not establish publication. */
  publishedTags?: ReadonlySet<string>;
  unknownTags?: ReadonlySet<string>;
  pathExists?: (tag: string, file: string) => boolean | undefined;
  manualEntries?: ReadonlyMap<string, string>; // result ID → release tag
  sitePathExists?: (file: string) => boolean | undefined;
};

const tagPattern = /^v\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/;
const appTest = /^Tests\/(?:[\w-]+\/)*[\w.-]+\.swift$/;
const siteTest = /^tests\/(?:[\w-]+\/)*[\w.-]+\.(?:test|spec)\.[jt]sx?$/;
const entryId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Reference = { kind: 'test' | 'manual' | 'site-test'; value: string };

export function evidenceReferences(text: string | undefined, subject?: 'site') {
  const [header, ...fields] = text?.trim().split(/\s*\|\s*/) ?? [];
  if (!header || (subject === 'site' ? header !== 'site' : !tagPattern.test(header))) return;
  const references: Reference[] = [];
  for (const field of fields) {
    const match = /^(test|manual): (\S+)$/.exec(field);
    if (!match) return;
    const value = match[2]!;
    if (subject === 'site') {
      if (match[1] !== 'test' || !siteTest.test(value)) return;
      references.push({ kind: 'site-test', value });
    } else if (match[1] === 'test' && appTest.test(value)) {
      references.push({ kind: 'test', value });
    } else if (match[1] === 'manual' && entryId.test(value)) {
      references.push({ kind: 'manual', value });
    } else return;
  }
  if (references.length) return { tag: header, references };
}

/** A successful check returns null. An unavailable source is distinct from a negative lookup. */
export function verifyEvidence(
  verifiedIn: string | undefined,
  { publishedTags, unknownTags, pathExists, manualEntries, sitePathExists }: EvidenceContext = {},
  subject?: 'site',
): string | null {
  if (!verifiedIn?.trim()) return 'missing verifiedIn';
  const record = evidenceReferences(verifiedIn, subject);
  if (!record)
    return 'invalid verifiedIn: expected a published tag and test/manual reference, or site | test';
  const { tag, references } = record;
  if (subject !== 'site') {
    if (!publishedTags || unknownTags?.has(tag)) return 'cannot verify published release tags';
    if (!publishedTags.has(tag)) return `unpublished release tag ${tag}`;
  }
  for (const { kind, value } of references) {
    const found =
      kind === 'site-test'
        ? sitePathExists?.(value)
        : kind === 'test'
          ? pathExists?.(tag, value)
          : manualEntries && manualEntries.get(value) === tag;
    if (found === undefined) return `cannot verify ${kind} ${value} (${tag})`;
    if (!found) return `no ${kind} ${value} for ${tag}`;
  }
  return null;
}

/** Only dated PASS results are evidence. The trial instructions and unfinished rows are prose. */
export function manualTrialEntries(markdown: string): Map<string, string> {
  const entries = new Map<string, string>();
  const seen = new Set<string>();
  const block = /^## Recorded trial results\s*\n([\s\S]*?)(?=^#{1,2} |(?![\s\S]))/m.exec(
    markdown,
  )?.[1];
  for (const line of block?.split('\n') ?? []) {
    const row =
      /^\| `([a-z0-9-]+)` \| `(v[^`]+)` \| (\d{4}-\d{2}-\d{2}) \| (PASS|FAIL) \| (\S.*?) \|$/.exec(
        line,
      );
    if (!row) continue;
    const id = row[1]!;
    const tag = row[2]!;
    const date = row[3]!;
    const result = row[4]!;
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (seen.has(id)) entries.delete(id);
    else if (
      entryId.test(id) &&
      tagPattern.test(tag) &&
      result === 'PASS' &&
      Number.isFinite(+parsedDate) &&
      parsedDate.toISOString().slice(0, 10) === date
    )
      entries.set(id, tag);
    seen.add(id);
  }
  return entries;
}
