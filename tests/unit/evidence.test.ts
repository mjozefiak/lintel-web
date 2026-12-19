import { expect, it } from 'vitest';
import { manualTrialEntries, verifyEvidence } from '@/content/evidence';
import { loadClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';
import {
  appTest,
  badEvidence,
  manualProof,
  otherTag,
  releaseTag,
  testProof,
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

it('reads unique, dated passing manual results for the same release', () => {
  const markdown = `| \`outside\` | \`${releaseTag}\` | 2026-12-19 | PASS | Outside result section |
## Recorded trial results

| \`meeting-notes\` | \`${releaseTag}\` | 2026-12-19 | PASS | Observed notes from a meeting |
| \`impossible\` | \`${releaseTag}\` | 2026-02-31 | PASS | Invalid date |
| \`failed\` | \`${releaseTag}\` | 2026-12-19 | FAIL | No notes |
| \`duplicate\` | \`${releaseTag}\` | 2026-12-19 | PASS | Notes existed |
| \`duplicate\` | \`${otherTag}\` | 2026-12-20 | FAIL | Notes were absent |
## Other instructions
| \`outside-again\` | \`${releaseTag}\` | 2026-12-19 | PASS | Outside result section |
`;
  const manualEntries = manualTrialEntries(markdown);
  expect([...manualEntries]).toEqual([['meeting-notes', releaseTag]]);
  expect(verifyEvidence(manualProof, { ...verification, manualEntries })).toBeNull();
  expect(
    verifyEvidence(`${otherTag} | manual: meeting-notes`, { ...verification, manualEntries }),
  ).toContain('no manual');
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
  const accepted = await loadClaimEvidence(env, {
    remote: true,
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
