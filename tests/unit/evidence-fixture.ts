import type { EvidenceContext } from '@/content/evidence';

export const releaseTag = 'v0.1.0-beta.2';
export const otherTag = 'v0.1.0-beta.3';
export const appTest = 'Tests/MeetingsPluginTests/Recording/SessionTests.swift';
export const testProof = `${releaseTag} | test: ${appTest}`;
export const manualProof = `${releaseTag} | manual: meeting-notes`;
export const verification: EvidenceContext = {
  publishedTags: new Set([releaseTag, otherTag]),
  pathExists: (tag, file) => tag === releaseTag && file === appTest,
  manualEntries: new Map([['meeting-notes', releaseTag]]),
  sitePathExists: (file) => file === 'tests/e2e/smoke.spec.ts',
};
export const badEvidence = [
  'TODO',
  'tbd',
  'x',
  '',
  releaseTag,
  `${releaseTag}: TODO`,
  `${releaseTag}: tested`,
  `${releaseTag} | test: Tests/NoTests.swift`,
  `${releaseTag} | test: Sources/Test.swift`,
  `v0.9.9 | test: ${appTest}`,
  `${releaseTag} | manual: unknown`,
  `${otherTag} | test: ${appTest}`,
  `${otherTag} | manual: meeting-notes`,
  `${releaseTag} | test: Tests/../Sources/Test.swift`,
];
