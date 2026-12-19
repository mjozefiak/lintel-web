import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import prettier from 'prettier';
import { expect, it, vi } from 'vitest';
import { manualTrialEntries, verifyEvidence } from '@/content/evidence';
import { appRepo } from '@/scripts/lib/app-repo.mjs';
import { fromSnapshot } from '@/lib/release';
import { readSelection } from '@/scripts/lib/selection.mjs';
import { writeSelection } from '@/scripts/lib/lookup.mjs';
import { loadClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';
import {
  appTest,
  badEvidence,
  manualProof,
  otherTag,
  releaseTag,
  testProof,
  taggedFiles,
  taggedFileVerification,
  verification,
} from './evidence-fixture';

it.each(badEvidence)('rejects invalid evidence %j', (entry) => {
  expect(verifyEvidence(entry, verification)).not.toBeNull();
});

it('accepts a source only when the exact tag and reference are verifiable', () => {
  expect(verifyEvidence(testProof, verification)).toBeNull();
  expect(verifyEvidence(manualProof, verification)).toBeNull();
  expect(verifyEvidence(`${testProof} | manual: meeting-notes`, verification)).toBeNull();
  expect(verifyEvidence(`${testProof} | manual: unknown`, verification)).toBe(
    'no manual unknown for v0.1.0-beta.2',
  );
  expect(verifyEvidence(testProof, { publishedTags: new Set([releaseTag]) })).toContain(
    'cannot verify test',
  );
  expect(verifyEvidence(testProof, { ...verification, unknownTags: new Set([releaseTag]) })).toBe(
    'cannot verify published release tags',
  );
});

const begin = '<!-- trial-results:begin -->';
const end = '<!-- trial-results:end -->';
const today = '2026-12-19';
const row = `meeting-notes | ${releaseTag} | ${today} | PASS | Observed notes from a meeting`;
const results = (rows: string) => `${begin}\n${rows}\n${end}`;
const entries = (markdown: string) => [...manualTrialEntries(markdown, today)];

it('reads a unique passing result on the same release and excludes invalid or future dates', () => {
  const valid = [['meeting-notes', releaseTag]];
  expect(entries(results(row))).toEqual(valid);
  expect(
    entries(
      results(
        [
          row,
          row.replace(today, '2026-02-31').replace('meeting-notes', 'impossible'),
          row.replace(today, '2099-12-18').replace('meeting-notes', 'future'),
        ].join('\n'),
      ),
    ),
  ).toEqual(valid);
  expect(entries(results(`${row}\n${row.replace(releaseTag, otherTag)}`))).toEqual([]);
  const manualEntries = manualTrialEntries(results(row), today);
  expect(verifyEvidence(manualProof, { ...verification, manualEntries })).toBeNull();
  expect(
    verifyEvidence(`${otherTag} | manual: meeting-notes`, { ...verification, manualEntries }),
  ).toContain('no manual');
});

it.each([
  results(`<!--\n${row}\n-->`),
  `<!--\n${results(row)}\n-->`,
  results(`\`\`\`\n${row}\n\`\`\``),
  `~~~text\n${results(row)}\n~~~`,
  `   ~~~\n\`\`\`\n~~\n~~~ still fenced\n${results(row)}\n~~~`,
  `${results(row)}\n${results('')}`,
  `${row}\n${results('')}`,
  results(row.replace(' | PASS | ', ' |  PASS | ')),
  results(row.replace('PASS', 'FAIL')),
  results(`${row} | extra column`),
  ` ${results(row)}`,
])('rejects invalid results region %#', (markdown) => {
  expect(entries(markdown)).toEqual([]);
});

it('preserves a real manual result document through repository Prettier formatting', async () => {
  const path = 'docs/launch/manual-trial.md';
  const original = await readFile(path, 'utf8');
  expect(original).toContain(`${begin}\n${end}`);
  const options = {
    ...(await prettier.resolveConfig(path)),
    filepath: path,
  };
  const valid = original.replace(`${begin}\n${end}`, results(row));
  const fenced = original.replace(
    `${begin}\n${end}`,
    `\`\`\`example\`\`\`\n\n\`\`\`\n${results(row)}\n\`\`\``,
  );
  expect(entries(await prettier.format(valid, options))).toEqual([['meeting-notes', releaseTag]]);
  expect(entries(await prettier.format(fenced, options))).toEqual([]);
});

it('permits a file reference only for a file fact and verifies its exact contents and tag', () => {
  const fact = { statedBy: 'file' } as const;
  const proof = `${releaseTag} | file: Package.swift :: ".macOS(.v26)"`;
  expect(verifyEvidence(proof, taggedFileVerification, fact)).toBeNull();
  expect(verifyEvidence(testProof, taggedFileVerification, fact)).toContain('invalid verifiedIn');
  expect(verifyEvidence(manualProof, taggedFileVerification, fact)).toContain('invalid verifiedIn');
  expect(verifyEvidence(proof, taggedFileVerification)).toContain('invalid verifiedIn');
  expect(verifyEvidence(proof.replace('.v26', '.v27'), taggedFileVerification, fact)).toContain(
    'no file',
  );
  expect(
    verifyEvidence(proof.replace(releaseTag, otherTag), taggedFileVerification, fact),
  ).toContain('no file');
});

it('reads Contents bytes from the same released tag and checks the records used by JSON-LD', async () => {
  const { productClaims } = await import('@/content/claims');
  const facts = productClaims.filter(({ statedBy }) => statedBy === 'file');
  const context = await loadClaimEvidence(
    {},
    {
      records: facts,
      remote: true,
      now: new Date('2026-12-19T13:00:00Z'),
      fetchImpl: async (target) => {
        const url = new URL(String(target));
        if (url.pathname.endsWith(`/releases/tags/${releaseTag}`))
          return Response.json({
            tag_name: releaseTag,
            draft: false,
            published_at: '2026-12-19T10:00:00Z',
          });
        expect(url.searchParams.get('ref')).toBe(`refs/tags/${releaseTag}`);
        const path = url.pathname.split('/contents/')[1]!;
        const body = taggedFiles[path];
        return body === undefined
          ? new Response(null, { status: 404 })
          : Response.json({
              type: 'file',
              path,
              encoding: 'base64',
              content: Buffer.from(body).toString('base64'),
            });
      },
    },
  );
  expect(
    facts.map((claim) => [claim.id, verifyEvidence(claim.verifiedIn, context, claim)]),
  ).toEqual([
    ['requirements-system', null],
    ['requirements-processor', null],
    ['license-mit', null],
  ]);
});

it('adapts published GitHub releases and exact tagged files into evidence, with offline failure closed', async () => {
  const records = [{ verifiedIn: testProof }, { verifiedIn: `${otherTag} | test: ${appTest}` }];
  const seen: string[] = [];
  const lookup =
    (fail: boolean): typeof fetch =>
    async (request, init) => {
      const url = new URL(String(request));
      seen.push(url.pathname);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer fixture');
      expect(url.host).toBe('api.github.com');
      if (fail) return new Response(null, { status: 503 });
      if (url.pathname.endsWith(releaseTag))
        return Response.json({
          tag_name: releaseTag,
          draft: false,
          published_at: '2026-12-19T10:00:00Z',
        });
      if (url.pathname.endsWith(otherTag)) return new Response(null, { status: 404 });
      expect(url.searchParams.get('ref')).toBe(`refs/tags/${releaseTag}`);
      expect(url.pathname.endsWith(`/contents/${appTest}`)).toBe(true);
      return Response.json({ type: 'file', path: appTest });
    };
  const env = { GITHUB_TOKEN: 'fixture' };
  const now = new Date('2026-12-19T13:00:00Z');
  const accepted = await loadClaimEvidence(env, {
    remote: true,
    now,
    records,
    fetchImpl: lookup(false),
  });
  expect(verifyEvidence(testProof, accepted)).toBeNull();
  expect(verifyEvidence(records[1]!.verifiedIn, accepted)).toBe(
    `unpublished release tag ${otherTag}`,
  );
  expect(seen).toHaveLength(3);
  const unavailable = await loadClaimEvidence(env, {
    remote: true,
    now,
    records,
    fetchImpl: lookup(true),
  });
  expect(verifyEvidence(testProof, unavailable)).toBe('cannot verify published release tags');
  const offline = await loadClaimEvidence(env, {
    records,
    fetchImpl: () => {
      throw new Error('network requested');
    },
  });
  expect(verifyEvidence(testProof, offline)).toBe('cannot verify published release tags');
});

it('uses the same repository for evidence, selection and fallback download links', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'lintel-claim-repo-'));
  for (const override of [
    { GITHUB_REPO: 'example/renamed-app' },
    { RELEASE_REPO: 'example/renamed-app' },
  ]) {
    const env = { ...override, RELEASE_SELECTION_FILE: join(temp, 'selection.json') };
    const download = fromSnapshot(env);
    const seen: string[] = [];
    const fetchImpl = async (target: URL | Request | string) => {
      seen.push(String(target));
      return String(target).includes('/releases/tags/')
        ? Response.json({
            tag_name: releaseTag,
            draft: false,
            published_at: '2026-12-18T10:00:00Z',
          })
        : String(target).includes('/contents/')
          ? Response.json({ type: 'file', path: appTest })
          : Response.json([]);
    };
    await writeSelection(env, { fetchImpl, log: () => {} });
    expect(readSelection(env).record?.repo).toBe('example/renamed-app');
    const context = await loadClaimEvidence(env, {
      remote: true,
      records: [{ verifiedIn: testProof }],
      fetchImpl,
      now: new Date('2026-12-19'),
    });
    expect(seen).toHaveLength(3);
    expect(
      seen.every((target) => new URL(target).pathname.startsWith('/repos/example/renamed-app/')),
    ).toBe(true);
    expect(context.repository).toBe(download.repo);
    expect(download.dmgUrl).toContain(`github.com/${download.repo}/releases/download/`);
    expect(download.notesUrl).toContain(`github.com/${download.repo}/releases/tag/`);
    expect(verifyEvidence(testProof, context)).toBeNull();
  }
  expect(fromSnapshot().repo).toBe(appRepo({}));
});

it('binds exact site content and rejects a different content fragment', async () => {
  const root = await mkdtemp(join(tmpdir(), 'lintel-claim-content-'));
  const rootPath = await import('node:fs/promises').then((fs) => fs.realpath(root));
  await writeFile(
    join(rootPath, 'article.md'),
    'An unrelated note.\n<!-- claim: wording -->\nA recorded statement.\n',
  );
  const claim = {
    id: 'wording',
    subject: 'site',
    verifiedIn: 'site | content: article.md :: "A recorded statement."',
  } as const;
  const unrelated = { ...claim, verifiedIn: 'site | content: article.md :: "An unrelated note."' };
  const withoutMarker = { ...claim, id: 'other' };
  const cwd = vi.spyOn(process, 'cwd').mockReturnValue(rootPath);
  try {
    const context = await loadClaimEvidence({}, { records: [claim, unrelated, withoutMarker] });
    expect(verifyEvidence(claim.verifiedIn, context, claim)).toBeNull();
    expect(verifyEvidence(unrelated.verifiedIn, context, unrelated)).toContain('no site-content');
    expect(verifyEvidence(withoutMarker.verifiedIn, context, withoutMarker)).toContain(
      'no site-content',
    );
  } finally {
    cwd.mockRestore();
  }
});

it('accepts a site test only in a file that never skips or conditionally registers tests', async () => {
  const id = 'discovery-brand';
  const smoke = await readFile('tests/e2e/smoke.spec.ts', 'utf8');
  const unsupported = (claim: string) =>
    `unsupported test form for ${claim}: write it as test("title [${claim}]", async () => {...}) directly in the file or inside a plain describe, not in a loop; skip, fixme, todo, only, fail and local imports may not appear anywhere in the evidence file`;
  const cases = [
    {
      name: 'real smoke.spec.ts',
      file: 'tests/e2e/smoke.spec.ts',
      source: smoke,
      claimId: 'site-no-trackers',
      title: 'sets no cookies',
      expected: true,
    },
    {
      name: 'for of + test.describe',
      file: 'tests/e2e/loop.spec.ts',
      source: `for (const locale of ['en', 'pl']) {
        test.describe(\`/\${locale}/\`, () => {
          test('for of + test.describe [${id}]', async ({ page }) => { await page.goto('/'); });
        });
      }`,
      expected: 'unsupported',
    },
    {
      name: 'for of over an empty list',
      source: `for (const page of ['en'].filter((p) => p === 'de')) test('for of over an empty list [${id}]', () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'imported hook',
      source: `import { guard } from '../support/guard';
      test.beforeEach(guard);
      test('imported hook [${id}]', async () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'imported test',
      source: `import { test } from '@/tests/support/fixtures';
      test('imported test [${id}]', async () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'package import',
      source: `import { test } from '@playwright/test';
      test('package import [${id}]', async () => {});`,
      expected: true,
    },
    { name: 'plain it', source: `it('plain it [${id}]', () => {});`, expected: true },
    { name: 'plain test', source: `test('plain test [${id}]', async () => {});`, expected: true },
    {
      name: 'function expression',
      source: `test('function expression [${id}]', function () {});`,
      expected: true,
    },
    {
      name: 'plain describe',
      source: `describe('outer', () => it('plain describe [${id}]', () => {}));`,
      expected: true,
    },
    {
      name: 'test.describe',
      source: `test.describe('outer', () => { test('test.describe [${id}]', async ({ page }) => {}); });`,
      expected: true,
    },
    {
      name: 'nested describes',
      source: `describe('outer', () => test.describe('inner', () => it('nested describes [${id}]', () => {})));`,
      expected: true,
    },
    {
      name: 'sibling case',
      source: `describe('group', () => { it('sibling', () => {}); test('sibling case [${id}]', () => {}); });`,
      expected: true,
    },
    {
      name: 'body slow',
      source: `test('body slow [${id}]', async () => { test.slow(); });`,
      expected: true,
    },
    {
      name: 'file test.skip(fn, opis)',
      source: `test.skip(({ page }) => !!page, 'opis');
      test('file test.skip(fn, opis) [${id}]', async () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'file test.skip(condition, opis)',
      source: `test.skip(process.env.CI, 'opis');
      test('file test.skip(condition, opis) [${id}]', async () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'file test.skip()',
      source: `test.skip();
      test('file test.skip() [${id}]', async () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'file test.fixme()',
      source: `test.fixme();
      test('file test.fixme() [${id}]', async () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'body test.fail',
      source: `test('body test.fail [${id}]', async () => { test.fail(); });`,
      expected: 'unsupported',
    },
    {
      name: 'file test.beforeEach(test.skip)',
      source: `test.beforeEach(() => test.skip());
      test('file test.beforeEach(test.skip) [${id}]', async () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'file beforeEach ctx.skip',
      source: `beforeEach((ctx) => { ctx.skip(); });
      it('file beforeEach ctx.skip [${id}]', () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'info.skip',
      source: `test('info.skip [${id}]', async ({ page }, info) => { info.skip(); });`,
      expected: 'unsupported',
    },
    {
      name: 'body testInfo.skip',
      source: `test('body testInfo.skip [${id}]', async ({ page }, testInfo) => { testInfo.skip(); });`,
      expected: 'unsupported',
    },
    {
      name: 'body test.info().fixme',
      source: `test('body test.info().fixme [${id}]', async () => { test.info().fixme(); });`,
      expected: 'unsupported',
    },
    {
      name: 'if test',
      source: `const w = true;
      if (w) test('if test [${id}]', () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'if describe',
      source: `const w = true;
      if (w) describe('group', () => { it('if describe [${id}]', () => {}); });`,
      expected: 'unsupported',
    },
    {
      name: 'and test',
      source: `const w = true;
      w && test('and test [${id}]', () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'it options',
      source: `it('it options [${id}]', { skip: true }, () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'test options',
      source: `test('test options [${id}]', { tag: '@slow' }, () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'describe options',
      source: `describe('group', { skip: true }, () => { test('describe options [${id}]', () => {}); });`,
      expected: 'unsupported',
    },
    {
      name: 'conditional alias',
      source: `const d = process.env.CI ? describe : describe.skip;
      d('group', () => { it('conditional alias [${id}]', () => {}); });`,
      expected: 'unsupported',
    },
    {
      name: 'describe skipIf',
      source: `describe.skipIf(!process.env.CI)('group', () => { test('describe skipIf [${id}]', () => {}); });`,
      expected: 'unsupported',
    },
    {
      name: 'test skip',
      source: `test.skip('test skip [${id}]', () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'it each',
      source: `it.each([1])('it each [${id}]', () => {});`,
      expected: 'unsupported',
    },
    {
      name: 'describe serial',
      source: `test.describe.serial('group', () => { test('describe serial [${id}]', () => {}); });`,
      expected: 'unsupported',
    },
    {
      name: 'unknown wrapper',
      source: `runTest(() => test('unknown wrapper [${id}]', () => {}));`,
      expected: 'unsupported',
    },
    {
      name: 'group skip call',
      source: `test.describe('group', () => { test.skip(); test('group skip call [${id}]', () => {}); });`,
      expected: 'unsupported',
    },
    {
      name: 'group hook skip',
      source: `test.describe('group', () => {
        test.beforeEach(() => test.skip());
        test('group hook skip [${id}]', () => {});
      });`,
      expected: 'unsupported',
    },
    { name: 'missing body', source: `it('missing body [${id}]');`, expected: 'unsupported' },
    {
      name: 'suite name',
      source: `describe('suite name [${id}]', () => {});`,
      expected: 'unsupported',
    },
    { name: 'comment', source: `// it('comment [${id}]', () => {});`, expected: 'missing' },
  ] satisfies {
    name: string;
    source: string;
    expected: true | 'unsupported' | 'missing';
    file?: string;
    claimId?: string;
    title?: string;
  }[];
  const root = await mkdtemp(join(tmpdir(), 'lintel-claim-test-'));
  const meta = [];
  const records = [];
  for (const [index, entry] of cases.entries()) {
    const claimId = entry.claimId ?? id;
    const title = entry.title ?? entry.name;
    const file = entry.file ?? `tests/unit/case-${index}.test.ts`;
    await mkdir(join(root, dirname(file)), { recursive: true });
    await writeFile(join(root, file), entry.source);
    meta.push({ ...entry, file, title });
    records.push({
      id: claimId,
      subject: 'site' as const,
      verifiedIn: `site | test: ${file} :: "${title} [${claimId}]"`,
    });
  }
  const cwd = vi.spyOn(process, 'cwd').mockReturnValue(root);
  try {
    const context = await loadClaimEvidence({}, { records });
    for (const [index, entry] of meta.entries()) {
      const record = records[index]!;
      const claim = { id: entry.claimId ?? id, subject: 'site' as const };
      expect(verifyEvidence(record.verifiedIn, context, claim), entry.name).toBe(
        entry.expected === true
          ? null
          : entry.expected === 'missing'
            ? `no site-test ${entry.file} for site`
            : unsupported(claim.id),
      );
    }
  } finally {
    cwd.mockRestore();
  }
});

it.each(['2099-12-18T10:00:00Z', '2026-02-31T10:00:00Z'])(
  'rejects invalid release publication %s',
  async (published_at) => {
    const context = await loadClaimEvidence(
      {},
      {
        remote: true,
        records: [{ verifiedIn: testProof }],
        now: new Date('2026-12-19'),
        fetchImpl: async () => Response.json({ tag_name: releaseTag, draft: false, published_at }),
      },
    );
    expect(verifyEvidence(testProof, context)).toBe('cannot verify published release tags');
  },
);
