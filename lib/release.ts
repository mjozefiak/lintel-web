import snapshot from '../release.snapshot.json';
import {
  isValidRepo as validRepo,
  loadDownloadSelection,
  uploadedAsset,
  type GitHubAsset,
  type ReleaseFetch,
} from '../scripts/lib/releases.mjs';

export type { ReleaseFetch } from '../scripts/lib/releases.mjs';

/**
 * Build-time download data. The shared selector includes published betas, and the install
 * section labels them. The snapshot covers offline builds and repositories with no uploaded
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

/** Network calls must not be able to stall a build: Next gives static generation 60 seconds. */
export const REQUEST_TIMEOUT_MS = 10_000;

export function isValidRepo(value: string | undefined): value is string {
  return validRepo(value);
}

export function fromSnapshot(env: Env = {}): ReleaseInfo {
  return {
    repo: isValidRepo(env.GITHUB_REPO) ? env.GITHUB_REPO : snapshot.repo,
    version: snapshot.version,
    publishedAt: snapshot.publishedAt,
    dmgUrl: snapshot.dmgUrl,
    dmgSizeBytes: snapshot.dmgSizeBytes,
    sha256: snapshot.sha256,
    prerelease: snapshot.prerelease,
    notesUrl: snapshot.notesUrl,
    source: 'snapshot',
  };
}

/** `shasum -a 256 file` prints "<64 hex>  <name>"; anything else is not trusted. */
export function parseChecksum(text: string): string | null {
  const first = text.trim().split(/\s+/)[0] ?? '';
  return /^[0-9a-fA-F]{64}$/.test(first) ? first.toLowerCase() : null;
}

/** The legitimate "nothing to download yet" case: the snapshot is used even in strict mode. */
class NoDmgError extends Error {}

function githubReleaseUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  const url = URL.parse(value);
  if (url?.protocol === 'https:' && url.host === 'github.com') return url.href;
}

export async function loadReleaseData(
  env: Env,
  fetchImpl: ReleaseFetch = fetch,
  warn: (message: string) => void = (m) => console.warn(m),
): Promise<ReleaseData> {
  const repo = env.GITHUB_REPO;
  if (!repo) {
    warn('[release] GITHUB_REPO is not set: using release.snapshot.json.');
    return { info: fromSnapshot(env) };
  }
  if (!isValidRepo(repo)) {
    warn('[release] GITHUB_REPO is not in the form owner/name: using release.snapshot.json.');
    return { info: fromSnapshot({}) };
  }
  const publicHeaders: Record<string, string> = { 'user-agent': 'lintel-web-build' };
  try {
    const selection = await loadDownloadSelection({
      repo,
      token: env.GITHUB_TOKEN,
      fetchImpl,
    });
    if (!selection) throw new NoDmgError('no published release has an uploaded .dmg asset');
    const { release, dmg } = selection;
    if (!release.tag_name || !release.html_url || typeof release.prerelease !== 'boolean')
      throw new Error('the selected release is missing tag, notes URL or pre-release status');
    const notesUrl = githubReleaseUrl(release.html_url);
    const dmgUrl = githubReleaseUrl(dmg.browser_download_url);
    if (!notesUrl || !dmgUrl)
      throw new Error('the selected release notes and download URLs must use https://github.com');
    const checksumAsset = uploadedAsset(release, (name) => name.endsWith('.dmg.sha256'));
    let sha256: string | null = null;
    if (checksumAsset) {
      const checksum = await fetchImpl(checksumAsset.browser_download_url, {
        headers: publicHeaders,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      sha256 = checksum.ok ? parseChecksum(await checksum.text()) : null;
    }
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
  fetchImpl: ReleaseFetch = fetch,
  warn?: (message: string) => void,
): Promise<ReleaseInfo> {
  return (await loadReleaseData(env, fetchImpl, warn)).info;
}

let memo: Promise<ReleaseData> | undefined;
/** Share the release lookup between download, metadata and changelog consumers. */
export function getReleaseData(): Promise<ReleaseData> {
  memo ??= loadReleaseData(process.env);
  return memo;
}

export async function getRelease(): Promise<ReleaseInfo> {
  return (await getReleaseData()).info;
}
