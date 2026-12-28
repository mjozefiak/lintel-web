import { spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { catalog, catalogClaim, type CatalogProduct } from '@/content/catalog';
import { productClaims } from '@/content/claims';
import { badEvidence, testProof, manualProof, verification } from './evidence-fixture';
import { tempDir } from './helpers/temp';
import { loadClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';
import { siteEvidenceReport } from '@/scripts/lib/site-evidence.mjs';
import { en } from '@/content/en';
import { pages } from '@/content/pages';
import { pl } from '@/content/pl';
import { checkReviewDates, launchIssues, overdueFacts } from '../../scripts/launch-gate.mjs';

const empty = { claims: [], products: [], registry: [] };
const legalCopy = {
  en: { ...en.legal, sections: [] },
  pl: { ...en.legal, sections: [] },
};
const ready = { ...empty, legalCopy, verification };

describe('launch gate', () => {
  it.each([
    [true, undefined],
    [false, 1],
  ])(
    'fails Review dates when the changelog summaries are not all there (%s)',
    async (all, code) => {
      const before = process.exitCode;
      const freshness = vi.fn(async () => {});
      try {
        process.exitCode = undefined;
        await checkReviewDates({}, { freshness, summaries: async () => all });
        expect(process.exitCode).toBe(code);
        expect(freshness).toHaveBeenCalledOnce();
      } finally {
        process.exitCode = before;
      }
    },
  );

  it('exits with a reported launch blocker when SITE_LIVE is 1', () => {
    const result = spawnSync(process.execPath, ['scripts/launch-gate.mjs'], {
      encoding: 'utf8',
      env: { ...process.env, SITE_LIVE: '1' },
    });
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain('Claim speakers: unreleased');
  });

  it('exits successfully and reports a skip when SITE_LIVE is unset', () => {
    const env = { ...process.env };
    delete env.SITE_LIVE;
    const result = spawnSync(process.execPath, ['scripts/launch-gate.mjs'], {
      encoding: 'utf8',
      env,
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('Launch gate skipped');
  });

  it('passes with a coming claim and catalogue name', () => {
    const product = catalog.find(({ route }) => route === 'coming')!;
    const claim = catalogClaim(product);
    expect(launchIssues({ ...ready, claims: [claim], products: [product] })).toEqual([]);
  });

  it('keeps a regular product claim blocking if its status is changed to coming', () => {
    const pitch = productClaims.find(({ id }) => id === 'discovery-pitch')!;
    const original = launchIssues({ ...ready, claims: [pitch] });
    expect(original).toHaveLength(1);
    expect(launchIssues({ ...ready, claims: [{ ...pitch, status: 'coming' }] })).toEqual([
      'Claim discovery-pitch: coming',
    ]);
  });

  it('blocks evidence verified against a different repository from the download', () => {
    expect(
      launchIssues({
        ...ready,
        repository: 'fixture/download',
        verification: { ...verification, repository: 'fixture/evidence' },
      }),
    ).toEqual([
      'Claim evidence repository fixture/evidence differs from download repository fixture/download',
    ]);
  });

  it('lists a missing route on a catalogue name', () => {
    const product = catalog.find(({ name }) => name === 'Jira')!;
    const withoutRoute = { ...product, route: undefined };
    expect(
      launchIssues({ ...ready, products: [withoutRoute as unknown as CatalogProduct] }),
    ).toEqual(['Jira (actions-connector-jira): missing or unknown route']);
  });

  it('lists a missing route provider and missing dated evidence independently', () => {
    const product = catalog.find(({ name }) => name === 'Slack')!;
    expect(launchIssues({ ...ready, products: [product], evidence: [] })).toEqual([
      'Slack (actions-connector-slack): route zapier requires shipped actions-connector-zapier',
      'Slack (actions-connector-slack): missing dated source for route zapier',
    ]);
  });

  it('passes after one managed Zapier run with a dated vendor fact', () => {
    const slack = catalog.find(({ name }) => name === 'Slack')!;
    const zapier = catalog.find(({ name }) => name === 'Zapier')!;
    const shipped = {
      ...zapier,
      native: { status: 'shipped', verifiedIn: testProof },
    } as const;
    expect(launchIssues({ ...ready, products: [slack, shipped] })).toEqual([]);
  });

  it('requires a run for each endpoint provider', () => {
    // No name is reached this way since 2026-12-23; the gate keeps the rule.
    const groq = { ...catalog.find(({ name }) => name === 'Groq')!, route: 'endpoint' as const };
    const endpoint = catalog.find(({ id }) => id === 'writer-endpoint')!;
    const shipped = {
      ...endpoint,
      native: { status: 'shipped', verifiedIn: testProof },
    } as const;
    const fact = {
      catalogId: groq.id,
      route: 'endpoint',
      source: 'Docs',
      measuredOn: '2026-12-18',
    } as const;
    expect(launchIssues({ ...ready, products: [groq, shipped], evidence: [fact] })).toEqual([
      'Groq (writer-groq): endpoint run: missing verifiedIn',
    ]);
    expect(
      launchIssues({
        ...ready,
        products: [groq, shipped],
        evidence: [{ ...fact, verifiedIn: 'TODO' }],
      }),
    ).toEqual([expect.stringContaining('Groq (writer-groq): endpoint run: invalid verifiedIn')]);
    expect(
      launchIssues({
        ...ready,
        products: [groq, shipped],
        evidence: [{ ...fact, verifiedIn: testProof }],
      }),
    ).toEqual([]);
  });

  it('lists a shipped claim without verifiedIn and accepts one with it', () => {
    const base = { id: 'x', keys: [], source: 's', status: 'shipped' } as const;
    expect(launchIssues({ ...ready, claims: [base] })).toEqual(['Claim x: missing verifiedIn']);
    expect(launchIssues({ ...ready, claims: [{ ...base, verifiedIn: '  ' }] })).toEqual([
      'Claim x: missing verifiedIn',
    ]);
    expect(launchIssues({ ...ready, claims: [{ ...base, verifiedIn: testProof }] })).toEqual([]);
  });

  it('lets an unreleased claim lack verifiedIn but still blocks the launch', () => {
    const claim = { id: 'x', keys: [], source: 's', status: 'unreleased' } as const;
    expect(launchIssues({ ...ready, claims: [claim] })).toEqual(['Claim x: unreleased']);
  });

  it('keeps the launch closed until the privacy policy has a publication date (LIN-117)', () => {
    const page = pages.find(({ id }) => id === 'privacy')!;
    const gate = (privacyDate: string, published = true) =>
      launchIssues({ ...ready, registry: [{ ...page, published }], privacyDate });
    const issue = (problem: string) => [
      `Privacy page: the publication date ${problem} (content/privacy.ts)`,
    ];
    const missing = issue('is empty or not a real date');
    for (const date of ['', '[PUBLICATION DATE]', '2026-13-01', '2026-02-30', '23.12.2026'])
      expect(gate(date), date).toEqual(missing);
    expect(gate('2026-12-28')).toEqual([]);
    expect(gate('2099-01-01')).toEqual(issue('is in the future'));
    expect(gate('2020-01-01')).toEqual(
      issue('is before the day the text was approved (2026-12-28)'),
    );
    // A page that the build does not have needs no date.
    expect(gate('', false)).toEqual(['Page privacy: unpublished']);
  });

  it('keeps the approved product claim IDs on the launch checklist', () => {
    expect(productClaims.map(({ id }) => id).sort()).toEqual([
      'actions-approve',
      'actions-evidence',
      'actions-prepare',
      'actions-undo',
      'changelog-summaries',
      'clipboard',
      'cloud-models',
      'competitor-registry',
      'consent-reminder',
      'correct',
      'data-time-limits',
      'dictate',
      'dictation-audio-memory',
      'dictation-raw-shortcut',
      'dictation-trigger',
      'discovery-brand',
      'discovery-legal',
      'discovery-navigation',
      'discovery-pitch',
      'download-price',
      'encrypted-at-rest',
      'files',
      'files-full-disk-access',
      'free-mit',
      'gatekeeper',
      'hero-notes',
      'install-duration',
      'languages',
      'launcher-panel',
      'legal-placeholder',
      'license-mit',
      'local-first',
      'local-follow-up-memory',
      'manifesto',
      'network-housekeeping',
      'no-account',
      'no-bot',
      'no-telemetry',
      'notes-retention',
      'plugin-catalog',
      'privacy-dictation-provider',
      'privacy-external-links',
      'privacy-meeting-provider',
      'privacy-model-download',
      'privacy-notes-merge',
      'privacy-policy',
      'privacy-provider-test',
      'privacy-speaker-excerpts',
      'privacy-update-check',
      'privacy-update-download',
      'record',
      'record-audio-deleted',
      'record-points-checked',
      'requirements',
      'requirements-processor',
      'requirements-system',
      'site-motion',
      'site-no-trackers',
      'speakers',
      'spotlight-shortcuts',
      'suggest-recording',
      'tidy-up',
      'writer-api-key',
      'writer-choice',
      'writer-own-endpoint',
    ]);
  });

  it('has no shipped product claim without verifiedIn in the repository', () => {
    const issues = launchIssues();
    expect(issues.filter((line) => /^Claim .*: missing verifiedIn$/.test(line))).toEqual([]);
  });

  it('lists a shipped native catalogue name without verifiedIn and accepts one with it', () => {
    const zoom = catalog.find(({ id }) => id === 'capture-zoom')!;
    const shipped = { ...zoom, native: { status: 'shipped' } } as CatalogProduct;
    expect(launchIssues({ ...ready, products: [shipped] })).toEqual([
      'Zoom (capture-zoom): missing verifiedIn',
    ]);
    const blank = { ...zoom, native: { status: 'shipped', verifiedIn: '  ' } } as CatalogProduct;
    expect(launchIssues({ ...ready, products: [blank] })).toEqual([
      'Zoom (capture-zoom): missing verifiedIn',
    ]);
    const checked = {
      ...zoom,
      native: { status: 'shipped', verifiedIn: testProof },
    } as CatalogProduct;
    expect(launchIssues({ ...ready, products: [checked] })).toEqual([]);
  });

  it('has no shipped catalogue name without verifiedIn in the repository', () => {
    const issues = launchIssues();
    expect(
      issues.filter((line) => /\): (missing verifiedIn|invalid verifiedIn)/.test(line)),
    ).toEqual([]);
    // L0 decision 2026-12-18: no recorded real call yet, so the three block the launch instead.
    for (const id of ['capture-zoom', 'capture-google-meet', 'capture-microsoft-teams']) {
      const entry = catalog.find((product) => product.id === id)!;
      expect(entry.native?.status, id).toBe('shipped-at-launch');
      expect(issues, id).toContain(`${entry.name} (${id}): shipped-at-launch`);
    }
  });

  it.each(badEvidence)('rejects %j in app claims, native names and endpoint runs', (verifiedIn) => {
    const endpoint = catalog.find(({ id }) => id === 'writer-endpoint')!;
    const groq = { ...catalog.find(({ id }) => id === 'writer-groq')!, route: 'endpoint' as const };
    const native = { ...endpoint, native: { status: 'shipped', verifiedIn } } as const;
    const provider = { ...native, native: { status: 'shipped', verifiedIn: testProof } } as const;
    const claim = { id: 'x', keys: [], source: 'fixture', status: 'shipped', verifiedIn } as const;
    expect(launchIssues({ ...ready, claims: [claim] })).toHaveLength(1);
    expect(launchIssues({ ...ready, products: [native] })).toHaveLength(1);
    expect(
      launchIssues({
        ...ready,
        products: [provider, groq],
        evidence: [
          {
            catalogId: groq.id,
            route: 'endpoint',
            source: 'fixture',
            measuredOn: '2026-12-19',
            verifiedIn,
          },
        ],
      }),
    ).toEqual([expect.stringContaining('Groq (writer-groq): endpoint run:')]);
  });

  it('accepts a recorded trial result', () => {
    const claim = {
      id: 'x',
      keys: [],
      source: 'fixture',
      status: 'shipped',
      verifiedIn: manualProof,
    } as const;
    expect(launchIssues({ ...ready, claims: [claim] })).toEqual([]);
  });

  it('requires a passing site test report for the same commit as site evidence', async () => {
    const site = productClaims.find(({ id }) => id === 'site-no-trackers')!;
    const checked = {
      ...site,
      status: 'shipped',
      verifiedIn: 'site | test: tests/e2e/smoke.spec.ts :: "sets no cookies [site-no-trackers]"',
    } as const;
    const commit = 'a'.repeat(40);
    const sample = (status: string, sha = commit) =>
      JSON.stringify({
        config: { metadata: { commit: sha } },
        suites: [
          {
            title: 'smoke.spec.ts',
            specs: [
              {
                title: 'sets no cookies [site-no-trackers]',
                file: 'smoke.spec.ts',
                tests: [
                  {
                    projectName: 'desktop',
                    status,
                    expectedStatus: 'passed',
                    annotations: [],
                    results: [{ status: 'passed' }],
                  },
                  {
                    projectName: 'mobile',
                    status,
                    expectedStatus: 'passed',
                    annotations: [],
                    results: [{ status: 'passed' }],
                  },
                ],
              },
            ],
          },
        ],
      });
    async function verificationFor(report: string | undefined, sha = commit) {
      const root = tempDir('lintel-gate-site-');
      if (report !== undefined) {
        await mkdir(join(root, dirname(siteEvidenceReport)), { recursive: true });
        await writeFile(join(root, siteEvidenceReport), report);
      }
      const cwd = vi.spyOn(process, 'cwd').mockReturnValue(root);
      try {
        return await loadClaimEvidence({ GITHUB_SHA: sha }, { records: [checked] });
      } finally {
        cwd.mockRestore();
      }
    }
    expect(
      launchIssues({
        ...ready,
        claims: [checked],
        verification: await verificationFor(sample('expected')),
      }),
    ).toEqual([]);
    expect(
      launchIssues({ ...ready, claims: [checked], verification: await verificationFor(undefined) }),
    ).toEqual([expect.stringContaining('no test report')]);
    expect(
      launchIssues({
        ...ready,
        claims: [checked],
        verification: await verificationFor(sample('expected'), 'b'.repeat(40)),
      }),
    ).toEqual([expect.stringContaining('is for commit')]);
    expect(
      launchIssues({
        ...ready,
        claims: [checked],
        verification: await verificationFor(sample('skipped')),
      }),
    ).toEqual([expect.stringContaining('skipped')]);
  });

  it('fails the gate when one of the three call-capture names is marked shipped without proof', () => {
    for (const id of ['capture-zoom', 'capture-google-meet', 'capture-microsoft-teams']) {
      const mutated = catalog.map((entry) =>
        entry.id === id ? { ...entry, native: { status: 'shipped' as const } } : entry,
      );
      const name = catalog.find((entry) => entry.id === id)!.name;
      expect(launchIssues({ products: mutated }), id).toContain(
        `${name} (${id}): missing verifiedIn`,
      );
    }
  });

  it('lists missing release evidence and remaining pages, and the legal pages have no empty field', () => {
    // No date, whatever the day in content/privacy.ts: the policy may be published by now.
    const issues = launchIssues({ privacyDate: '' });
    expect(issues).toContain('Claim hero-notes: unreleased');
    expect(issues).toContain('Claim record: unreleased');
    expect(issues).toContain('Claim record-audio-deleted: unreleased');
    expect(issues).toContain('Claude (writer-claude): shipped-at-launch');
    expect(issues).toContain('Page alt-granola: unpublished');
    expect(issues).toContain(
      'Privacy page: the publication date is empty or not a real date (content/privacy.ts)',
    );
    expect(issues.filter((issue) => issue.startsWith('Legal page'))).toEqual([]);
  });

  it('stops on a bracketed field of the legal page, in either language', () => {
    for (const locale of ['en', 'pl'] as const) {
      const texts = structuredClone({ en: en.legal, pl: pl.legal });
      texts[locale].sections[0]!.text = '[Publisher name: to be completed]';
      expect(launchIssues({ ...ready, legalCopy: texts })).toEqual([
        `Legal page (${locale}): bracketed placeholders`,
      ]);
    }
  });

  it('lists a coming name whose badge has no translation', () => {
    const product = catalog.find(({ name }) => name === 'Things')!;
    const labels = { native: '', zapier: '', webhook: '', endpoint: '', coming: '' };
    expect(
      launchIssues({
        ...ready,
        products: [product],
        badgeLabels: { en: { ...labels, coming: 'Coming' }, pl: labels },
      }),
    ).toEqual(['Things (actions-connector-things): missing pl badge for coming']);
  });

  it('checks overdue facts separately and keeps old dates out of the launch calculation', () => {
    const slack = catalog.find(({ name }) => name === 'Slack')!;
    const zapier = catalog.find(({ name }) => name === 'Zapier')!;
    const shipped = {
      ...zapier,
      native: { status: 'shipped', verifiedIn: testProof },
    } as const;
    const fact = {
      catalogId: slack.id,
      route: 'zapier',
      source: 'Docs',
      measuredOn: '2025-12-18',
      reviewOn: '2026-12-18',
    } as const;
    expect(overdueFacts('2026-12-18', [fact])).toEqual([]);
    expect(overdueFacts('2026-12-19', [fact])).toEqual([fact]);
    expect(launchIssues({ ...ready, products: [slack, shipped], evidence: [fact] })).toEqual([]);
  });
});
