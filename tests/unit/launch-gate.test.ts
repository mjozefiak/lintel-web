import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { catalog, type CatalogProduct } from '@/content/catalog';
import { productClaims } from '@/content/claims';
import { en } from '@/content/en';
import { launchIssues, overdueFacts } from '../../scripts/launch-gate.mjs';

const empty = { claims: [], products: [], registry: [] };
const legalCopy = {
  en: { ...en.legal, sections: [] },
  pl: { ...en.legal, sections: [] },
};
const ready = { ...empty, legalCopy };

describe('launch gate', () => {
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
    const claim = { ...productClaims[0]!, id: 'later', status: 'coming' } as const;
    expect(launchIssues({ ...ready, claims: [claim], products: [product] })).toEqual([]);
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
      native: { status: 'shipped', verifiedIn: 'v0.1.0-beta.2: recorded managed run' },
    } as const;
    expect(launchIssues({ ...ready, products: [slack, shipped] })).toEqual([]);
  });

  it('requires a run for each endpoint provider', () => {
    const groq = catalog.find(({ name }) => name === 'Groq')!;
    const endpoint = catalog.find(({ id }) => id === 'writer-endpoint')!;
    const shipped = {
      ...endpoint,
      native: { status: 'shipped', verifiedIn: 'v0.1.0-beta.2: tested the generic endpoint' },
    } as const;
    const fact = {
      catalogId: groq.id,
      route: 'endpoint',
      source: 'Docs',
      measuredOn: '2026-12-18',
    } as const;
    expect(launchIssues({ ...ready, products: [groq, shipped], evidence: [fact] })).toEqual([
      'Groq (writer-groq): missing recorded endpoint run (verifiedIn)',
    ]);
    expect(
      launchIssues({
        ...ready,
        products: [groq, shipped],
        evidence: [{ ...fact, verifiedIn: 'TODO' }],
      }),
    ).toEqual(['Groq (writer-groq): missing recorded endpoint run (verifiedIn)']);
    expect(
      launchIssues({
        ...ready,
        products: [groq, shipped],
        evidence: [{ ...fact, verifiedIn: 'v0.1.0-beta.2: recorded Groq run' }],
      }),
    ).toEqual([]);
  });

  it('lists a shipped claim without verifiedIn and accepts one with it', () => {
    const base = { id: 'x', keys: [], source: 's', status: 'shipped' } as const;
    expect(launchIssues({ ...ready, claims: [base] })).toEqual(['Claim x: missing verifiedIn']);
    expect(launchIssues({ ...ready, claims: [{ ...base, verifiedIn: '  ' }] })).toEqual([
      'Claim x: missing verifiedIn',
    ]);
    expect(
      launchIssues({ ...ready, claims: [{ ...base, verifiedIn: 'v0.1.0-beta.2: kod i testy' }] }),
    ).toEqual([]);
  });

  it('lets an unreleased claim lack verifiedIn but still blocks the launch', () => {
    const claim = { id: 'x', keys: [], source: 's', status: 'unreleased' } as const;
    expect(launchIssues({ ...ready, claims: [claim] })).toEqual(['Claim x: unreleased']);
  });

  it('has no shipped product claim without verifiedIn in the repository', () => {
    const issues = launchIssues();
    expect(issues.filter((line) => /^Claim .*: missing verifiedIn$/.test(line))).toEqual([]);
    // tidy-up, network-housekeeping, files and consent-reminder moved here under the ADR 0005 reading of 2026-12-18.
    // files came back to shipped on 2026-12-19 with FilenamesOnlyPrivacyTests (lintel#505) passing on v0.1.0-beta.2.
    // requirements came back to shipped on 2026-12-18 with the released DMG read (lipo, Info.plist).
    for (const id of [
      'gatekeeper',
      'local-first',
      'dictate',
      'clipboard',
      'no-bot',
      'tidy-up',
      'network-housekeeping',
      'consent-reminder',
    ]) {
      expect(issues).toContain(`Claim ${id}: unreleased`);
    }
    expect(issues).toContain('Claim site-no-trackers: unreleased');
    expect(issues).toContain('Claim site-motion: unreleased');
    const verified = ['files', 'encrypted-at-rest', 'free-mit', 'requirements'];
    expect(
      productClaims.filter(({ status }) => status === 'shipped').map(({ id }) => id),
      'the shipped product claims',
    ).toEqual(verified);
    for (const id of verified) {
      expect(
        issues.filter((line) => line.startsWith(`Claim ${id}:`)),
        id,
      ).toEqual([]);
    }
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
      native: { status: 'shipped', verifiedIn: 'v0.1.0-beta.2: test call' },
    } as CatalogProduct;
    expect(launchIssues({ ...ready, products: [checked] })).toEqual([]);
  });

  it('has no shipped catalogue name without verifiedIn in the repository', () => {
    const issues = launchIssues();
    expect(
      issues.filter((line) => /: (missing verifiedIn|verifiedIn must start)/.test(line)),
    ).toEqual([]);
    // L0 decision 2026-12-18: no recorded real call yet, so the three block the launch instead.
    for (const id of ['capture-zoom', 'capture-google-meet', 'capture-microsoft-teams']) {
      const entry = catalog.find((product) => product.id === id)!;
      expect(entry.native?.status, id).toBe('shipped-at-launch');
      expect(issues, id).toContain(`${entry.name} (${id}): shipped-at-launch`);
    }
  });

  it.each(['TODO', 'v1: a check', 'v0.1.0-beta.2'])(
    'rejects a shipped catalogue name with invalid release evidence %s',
    (verifiedIn) => {
      const ollama = catalog.find(({ id }) => id === 'writer-ollama')!;
      const product = { ...ollama, native: { status: 'shipped', verifiedIn } } as const;
      expect(launchIssues({ ...ready, products: [product] })).toEqual([
        'Ollama (writer-ollama): verifiedIn must start with a release tag and describe the check',
      ]);
    },
  );

  it('fails the gate when one of the three call-capture names is shipped again without proof', () => {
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

  it('lists missing release evidence, remaining pages and placeholders in both languages', () => {
    const issues = launchIssues();
    expect(issues).toContain('Claim hero-notes: unreleased');
    expect(issues).toContain('Claim record: unreleased');
    expect(issues).toContain('Claim record-audio-deleted: unreleased');
    expect(issues).toContain('Claude (writer-claude): shipped-at-launch');
    expect(issues).toContain('Page privacy: unpublished');
    expect(issues).toContain('Legal page (en): bracketed placeholders');
    expect(issues).toContain('Legal page (pl): bracketed placeholders');
  });

  it('lists a coming name whose badge has no translation', () => {
    const product = catalog.find(({ name }) => name === 'OpenCode')!;
    const labels = { native: '', zapier: '', webhook: '', endpoint: '', coming: '' };
    expect(
      launchIssues({
        ...ready,
        products: [product],
        badgeLabels: { en: { ...labels, coming: 'Coming' }, pl: labels },
      }),
    ).toEqual(['OpenCode (writer-opencode): missing pl badge for coming']);
  });

  it('checks overdue facts separately and keeps old dates out of the launch calculation', () => {
    const slack = catalog.find(({ name }) => name === 'Slack')!;
    const zapier = catalog.find(({ name }) => name === 'Zapier')!;
    const shipped = {
      ...zapier,
      native: { status: 'shipped', verifiedIn: 'v0.1.0-beta.2: managed run' },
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
