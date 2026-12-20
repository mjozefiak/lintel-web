export type EvidenceSubject = { id?: string; subject?: 'site'; statedBy?: 'file' };

export type EvidenceContext = {
  repository?: string;
  /** Tags confirmed by release metadata. A Git tag alone does not establish publication. */
  publishedTags?: ReadonlySet<string>;
  unknownTags?: ReadonlySet<string>;
  pathExists?: (tag: string, file: string) => boolean | undefined;
  fileContains?: (tag: string, file: string, fragment: string) => boolean | undefined;
  manualEntries?: ReadonlyMap<string, string>; // result ID → release tag
  siteReferenceExists?: (reference: Excerpt, claimId: string) => boolean | string | undefined;
};

const tag = /v\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?/;
const tagPattern = new RegExp(`^${tag.source}$`);
const appTest = /^Tests\/(?:[\w-]+\/)*[\w.-]+\.swift$/;
const filePath = /^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/;
const entryId = /[a-z0-9]+(?:-[a-z0-9]+)*/;
const entryPattern = new RegExp(`^${entryId.source}$`);

type Excerpt = { kind: 'file' | 'site-test' | 'site-content'; value: string; fragment: string };
type Reference = Excerpt | { kind: 'test' | 'manual'; value: string };

export function evidenceReferences(text: string | undefined, claim: EvidenceSubject = {}) {
  const [, header, fields] = /^(\S+)([\s\S]*)$/.exec(text?.trim() ?? '') ?? [];
  if (
    !header ||
    fields === undefined ||
    (claim.subject === 'site' ? header !== 'site' : !tagPattern.test(header))
  )
    return;
  const references: Reference[] = [];
  const field = /\s*\|\s*(test|manual|file|content): ([^\s|]+)(?: :: ("(?:[^"\\\r\n]|\\.)+"))?/gy;
  let offset = 0;
  while (offset < fields.length) {
    const match = field.exec(fields);
    if (!match) return;
    offset = field.lastIndex;
    const [, kind, value, quoted] = match;
    if (quoted) {
      let fragment: string;
      try {
        fragment = JSON.parse(quoted);
      } catch {
        return;
      }
      if (!filePath.test(value!) || !fragment.trim()) return;
      if (claim.subject === 'site' && !claim.statedBy && (kind === 'test' || kind === 'content')) {
        references.push({
          kind: kind === 'test' ? 'site-test' : 'site-content',
          value: value!,
          fragment,
        });
      } else if (claim.subject !== 'site' && claim.statedBy === 'file' && kind === 'file') {
        references.push({ kind, value: value!, fragment });
      } else return;
      continue;
    }
    if (claim.subject === 'site' || claim.statedBy) return;
    if (kind === 'test' && appTest.test(value!)) references.push({ kind, value: value! });
    else if (kind === 'manual' && entryPattern.test(value!))
      references.push({ kind, value: value! });
    else return;
  }
  if (references.length) return { tag: header, references };
}

/** A successful check returns null. An unavailable source is distinct from a negative lookup. */
export function verifyEvidence(
  verifiedIn: string | undefined,
  context: EvidenceContext = {},
  claim: EvidenceSubject = {},
): string | null {
  if (!verifiedIn?.trim()) return 'missing verifiedIn';
  const record = evidenceReferences(verifiedIn, claim);
  if (!record)
    return 'invalid verifiedIn: expected an evidence reference matching the claim subject';
  const { tag, references } = record;
  if (claim.subject !== 'site') {
    if (!context.publishedTags || context.unknownTags?.has(tag))
      return 'cannot verify published release tags';
    if (!context.publishedTags.has(tag)) return `unpublished release tag ${tag}`;
  }
  for (const reference of references) {
    const { kind, value } = reference;
    let found;
    switch (kind) {
      case 'test':
        found = context.pathExists?.(tag, value);
        break;
      case 'manual':
        found = context.manualEntries && context.manualEntries.get(value) === tag;
        break;
      case 'file':
        found = context.fileContains?.(tag, value, reference.fragment);
        break;
      default:
        found = claim.id ? context.siteReferenceExists?.(reference, claim.id) : false;
    }
    if (found === undefined) return `cannot verify ${kind} ${value} (${tag})`;
    if (typeof found === 'string') return found;
    if (!found) return `no ${kind} ${value} for ${tag}`;
  }
  return null;
}

export function validDate(date: string, today: string): boolean {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === date && date <= today;
}

const begin = '<!-- trial-results:begin -->';
const end = '<!-- trial-results:end -->';
const resultRow = new RegExp(
  `^(${entryId.source}) \\| (${tag.source}) \\| (\\d{4}-\\d{2}-\\d{2}) \\| PASS \\| ([^\\s|](?:[^|]*[^\\s|])?)$`,
);

/** Only the single results region, outside Markdown comments and fences, can establish a PASS. */
export function manualTrialEntries(
  markdown: string,
  today = new Date().toISOString().slice(0, 10),
) {
  const lines = markdown.split(/\r?\n/);
  const empty = () => new Map<string, string>();
  if (markdown.split(begin).length !== 2 || markdown.split(end).length !== 2) return empty();

  const entries = empty();
  const seen = new Set<string>();
  let region = false;
  let closed = false;
  let fence: string | undefined;
  let comment = false;
  for (const line of lines) {
    if (line === begin || line === end) {
      if (fence || comment || (line === end && !region)) return empty();
      region = line === begin;
      closed = line === end;
      continue;
    }
    if (region) {
      if (line === '') continue;
      const row = resultRow.exec(line);
      if (!row || /<!--|-->/.test(line)) return empty();
      const [, id, release, date] = row;
      if (seen.has(id!)) entries.delete(id!);
      else if (validDate(date!, today)) entries.set(id!, release!);
      seen.add(id!);
    } else {
      const [, marks, rest = ''] = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line) ?? [];
      if (fence) {
        if (marks && marks[0] === fence[0] && marks.length >= fence.length && /^[ \t]*$/.test(rest))
          fence = undefined;
      } else if (!comment && marks && (marks[0] === '~' || !rest.includes('`'))) {
        fence = marks;
      } else {
        for (const [marker] of line.matchAll(/<!--|-->/g)) comment = marker === '<!--';
      }
    }
  }
  return closed ? entries : empty();
}
