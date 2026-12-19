import { appRepo, configuredAppRepo } from '../scripts/lib/app-repo.mjs';
import snapshot from '../release.snapshot.json';
import {
  isValidRepo as validRepo,
  uploadedAsset,
  type GitHubAsset,
} from '../scripts/lib/releases.mjs';
import { parseChecksum } from '../scripts/lib/checksum.mjs';
import { recordRendered } from '../scripts/lib/rendered.mjs';
import { downloadLinks, readSelection, type Selection } from '../scripts/lib/selection.mjs';

export type { ReleaseFetch } from '../scripts/lib/releases.mjs';

/**
 * Build-time download data, read from the build's one release lookup (`lookup-release.mjs`): no
 * request is made here. The shared selector includes published betas, and the install section
 * shows them like any release (no label). The snapshot covers offline builds and repositories with no uploaded
 * DMG. Strict mode propagates API, network and format errors. A missing checksum hides the SHA line.
 */
export type ReleaseInfo = {
  repo: string;
  version: string;
  publishedAt: string;
  dmgUrl: string;
  dmgSizeBytes: number;
  sha256: string | null;
  prerelease: boolean;
  notesUrl: string;
  /** Whether the data came from GitHub during this build or from the committed snapshot. */
  source: 'github' | 'snapshot';
};

type Env = Record<string, string | undefined>;
type ReleaseData = { info: ReleaseInfo; changelogAsset?: GitHubAsset };

export function isValidRepo(value: string | undefined): value is string {
  return validRepo(value);
}

export function fromSnapshot(env: Env = {}): ReleaseInfo {
  const repo = appRepo(env);
  const releases = `https://github.com/${repo}/releases`;
  const tag = `v${snapshot.version}`;
  return {
    repo,
    version: snapshot.version,
    publishedAt: snapshot.publishedAt,
    dmgUrl: `${releases}/download/${tag}/${snapshot.dmgAsset}`,
    dmgSizeBytes: snapshot.dmgSizeBytes,
    // Never the hash in the snapshot file: the snapshot is a fallback for a build that could not read
    // GitHub, and BC §2 hides the SHA line then instead of showing a value that may be stale.
    sha256: null,
    prerelease: snapshot.prerelease,
    notesUrl: `${releases}/tag/${tag}`,
    source: 'snapshot',
  };
}

export { parseChecksum };

/** The legitimate "nothing to download yet" case: the snapshot is used even in strict mode. */
class NoDmgError extends Error {}

export async function loadReleaseData(
  env: Env,
  warn: (message: string) => void = (m) => console.warn(m),
): Promise<ReleaseData> {
  const repo = configuredAppRepo(env);
  if (!repo) {
    warn('[release] GITHUB_REPO is not set: using release.snapshot.json.');
    return { info: fromSnapshot(env) };
  }
  if (!isValidRepo(repo)) {
    warn('[release] GITHUB_REPO is not in the form owner/name: using release.snapshot.json.');
    return { info: fromSnapshot({}) };
  }
  const { record, problem } = readSelection(env);
  if (!record) warn(`[release] ${problem}: using release.snapshot.json.`);
  const data = record ? fromSelection(repo, record, env, warn) : { info: fromSnapshot(env) };
  // `next dev` renders on request: only a build leaves a record for `postbuild` to compare.
  if (env.NODE_ENV !== 'development')
    recordRendered(env, { buildId: record?.buildId ?? null, ...data.info });
  return data;
}

function fromSelection(
  repo: string,
  record: Selection,
  env: Env,
  warn: (message: string) => void,
): ReleaseData {
  try {
    if (record.error !== undefined) throw new Error(record.error);
    if (!record.selection)
      throw new NoDmgError('no published release has a DMG, checksum or feed asset');
    const { release, dmg, checksum } = record.selection;
    const { notesUrl, dmgUrl } = downloadLinks(release, dmg);
    if (checksum?.error !== undefined) throw new Error(checksum.error);
    const sha256 = checksum?.text ? parseChecksum(checksum.text, dmg.name) : null;
    if (!sha256)
      warn('[release] no usable .dmg.sha256 asset: the install section will hide the SHA line.');
    return {
      info: {
        repo,
        version: release.tag_name.replace(/^v/, ''),
        publishedAt: release.published_at ?? snapshot.publishedAt,
        dmgUrl,
        dmgSizeBytes: dmg.size,
        sha256,
        prerelease: release.prerelease,
        notesUrl,
        source: 'github',
      },
      changelogAsset: uploadedAsset(release, (name) => name === 'CHANGELOG.md'),
    };
  } catch (error) {
    if (env.RELEASE_STRICT === '1' && !(error instanceof NoDmgError)) throw error;
    warn(`[release] ${(error as Error).message}: using release.snapshot.json.`);
    return { info: fromSnapshot(env) };
  }
}

export function megabytes(bytes: number): number {
  return Math.max(1, Math.round(bytes / (1024 * 1024)));
}

export async function loadRelease(
  env: Env,
  warn?: (message: string) => void,
): Promise<ReleaseInfo> {
  return (await loadReleaseData(env, warn)).info;
}

let memo: Promise<ReleaseData> | undefined;
/** Share the release data between download, metadata and changelog consumers. */
export function getReleaseData(): Promise<ReleaseData> {
  memo ??= loadReleaseData(process.env);
  return memo;
}

export async function getRelease(): Promise<ReleaseInfo> {
  return (await getReleaseData()).info;
}
