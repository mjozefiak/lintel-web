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

export const taggedFiles: Readonly<Record<string, string>> = {
  'Package.swift': 'platforms: [.macOS(.v26)],',
  'Resources/Info.plist': '<key>LSMinimumSystemVersion</key>\n\t<string>26.0</string>',
  'scripts/make-app.sh': 'swift build -c "$CONFIGURATION" --arch arm64 --product "$APP_NAME"',
  LICENSE: 'MIT License',
};

export const taggedFileVerification: EvidenceContext = {
  ...verification,
  fileContains: (tag, file, fragment) =>
    tag === releaseTag && (taggedFiles[file]?.includes(fragment) ?? false),
};
