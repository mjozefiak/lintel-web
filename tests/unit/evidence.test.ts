import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

it('requires a site test title on an executable case in an enabled suite', async () => {
  const id = 'discovery-brand';
  const root = await mkdtemp(join(tmpdir(), 'lintel-claim-test-'));
  const file = 'tests/unit/probe.test.ts';
  const declarations = [
    ['case', `it('case [${id}]', run);`, true],
    ['each', `it.each([1])('each [${id}]', run);`, true],
    ['test each', `test.each([1])('test each [${id}]', run);`, true],
    ['suite', `describe('suite [${id}]', run);`, false],
    ['missing body', `it('missing body [${id}]');`, false],
    ['hook', `test.beforeEach('hook [${id}]', run);`, false],
    ['disabled declaration', `it.skip('disabled declaration [${id}]');`, false],
    ['skipped', `it.skip('skipped [${id}]', run);`, false],
    ['todo', `it.todo('todo [${id}]');`, false],
    ['fixme', `test.fixme('fixme [${id}]', run);`, false],
    ['xit', `xit('xit [${id}]', run);`, false],
    ['body fixme', `test('body fixme [${id}]', () => test.fixme());`, false],
    ['body testInfo.skip', `test('body testInfo.skip [${id}]', () => testInfo.skip());`, false],
    [
      'body test.info().fixme',
      `test('body test.info().fixme [${id}]', () => test.info().fixme());`,
      false,
    ],
    ['body slow', `test('body slow [${id}]', () => test.slow());`, true],
    [
      'suite skipIf',
      `describe.skipIf(!process.env.CI)('outer', () => test('suite skipIf [${id}]', run));`,
      false,
    ],
    [
      'suite runIf',
      `describe.runIf(true)('outer', () => test('suite runIf [${id}]', run));`,
      false,
    ],
    [
      'suite skip.for',
      `describe.skip.for([1])('outer', () => test('suite skip.for [${id}]', run));`,
      false,
    ],
    [
      'suite skipIf.each',
      `describe.skipIf(true).each([1])('outer', () => test('suite skipIf.each [${id}]', run));`,
      false,
    ],
    ['plain describe', `describe('outer', () => test('plain describe [${id}]', run));`, true],
    [
      'unknown group modifier',
      `test.describe.concurrent('outer', () => test('unknown group modifier [${id}]', run));`,
      false,
    ],
    [
      'serial group',
      `test.describe.serial('outer', () => test('serial group [${id}]', run));`,
      true,
    ],
    [
      'configure',
      `test.describe.configure({ mode: 'serial' });\ntest('configure [${id}]', run);`,
      true,
    ],
    [
      'suite skip',
      `test.describe('group', () => { test.skip(); test('suite skip [${id}]', run); });`,
      false,
    ],
    [
      'hook skip',
      `test.describe('group', () => {
        test.beforeEach(() => test.skip());
        test('hook skip [${id}]', run);
      });`,
      false,
    ],
    ['comment', `// it('comment [${id}]', run);`, false],
    [
      'nested',
      `describe.skip('outer', () => describe('inner', () => it('nested [${id}]', run)));`,
      false,
    ],
    ['xdescribe', `xdescribe('outer', () => it('xdescribe [${id}]', run));`, false],
    [
      'test.describe',
      `test.describe.skip('outer', () => test('test.describe [${id}]', run));`,
      false,
    ],
  ] as const;
  await mkdir(join(root, 'tests/unit'), { recursive: true });
  await writeFile(
    join(root, file),
    ['const run = () => {};', ...declarations.map(([, source]) => source)].join('\n'),
  );
  const records = declarations.map(([title]) => ({
    id,
    subject: 'site' as const,
    verifiedIn: `site | test: ${file} :: "${title} [${id}]"`,
  }));
  const cwd = vi.spyOn(process, 'cwd').mockReturnValue(root);
  try {
    const context = await loadClaimEvidence({}, { records });
    for (const [index, [title, , executable]] of declarations.entries()) {
      const claim = records[index]!;
      expect(verifyEvidence(claim.verifiedIn, context, claim), title).toBe(
        executable ? null : `no site-test ${file} for site`,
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
