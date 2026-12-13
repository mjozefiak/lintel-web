import snapshot from '../release.snapshot.json';
import {
  isValidRepo as validRepo,
  publishedNewestFirst,
  releasePages,
} from '../scripts/lib/releases.mjs';

/**
 * Release data for the install section, read at BUILD time (decision D9): the browser never calls
 * GitHub. The release is the newest PUBLISHED one with an uploaded `.dmg` asset (asset `state`
 * `uploaded`, as for the update feed's `appcast.xml`; an `open` upload is unfinished): drafts are
 * excluded and pre-releases are included (owner decision of 2026-11-21, the first public builds are
 * betas; the update feed follows the same rule, see `scripts/lib/releases.mjs`), and nothing on the
 * page labels a pre-release. When the API fails, no release has a `.dmg`, or the repository is not configured,
 * the committed snapshot is used and a warning is logged. Strict mode (`RELEASE_STRICT=1`, set by the
 * deploy workflow) throws on an API, network or format error instead, so production never ships the
 * placeholder button next to a newer update feed; "no published release has a .dmg yet" still uses
 * the snapshot. A missing or not uploaded checksum asset
 * leaves `sha256` null, and the install section then hides the SHA line instead of printing a guess.
 */
export type ReleaseInfo = {
  repo: string;
  version: string;
  publishedAt: string;
  dmgUrl: string;
  dmgSizeBytes: number;
  sha256: string | null;
  /** Where the numbers came from; a `snapshot` is placeholder data until a real release exists. */
  source: 'github' | 'snapshot';
};

type Env = Record<string, string | undefined>;
type Fetch = (
  url: string,
  init?: { headers?: Record<string, string>; signal?: AbortSignal },
) => Promise<Response>;

/** Network calls must not be able to stall a build: Next gives static generation 60 seconds. */
export const REQUEST_TIMEOUT_MS = 10_000;

export function isValidRepo(value: string | undefined): value is string {
  return validRepo(value);
}

/** `state` is `uploaded` once GitHub has the whole file; `open` while an upload is unfinished. */
type GitHubAsset = { name: string; size: number; browser_download_url: string; state: string };
type GitHubRelease = {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  assets: GitHubAsset[];
};

/** The release's uploaded asset whose name ends in `suffix`, or `undefined`. */
const uploadedAsset = (release: GitHubRelease, suffix: string) =>
  release.assets?.find((a) => a.name.endsWith(suffix) && a.state === 'uploaded');

export function fromSnapshot(env: Env = {}): ReleaseInfo {
  return {
    repo: isValidRepo(env.GITHUB_REPO) ? env.GITHUB_REPO : snapshot.repo,
    version: snapshot.version,
    publishedAt: snapshot.publishedAt,
    dmgUrl: snapshot.dmgUrl,
    dmgSizeBytes: snapshot.dmgSizeBytes,
    sha256: snapshot.sha256,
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

export async function loadRelease(
  env: Env,
  fetchImpl: Fetch = fetch,
  warn: (message: string) => void = (m) => console.warn(m),
): Promise<ReleaseInfo> {
  const repo = env.GITHUB_REPO;
  if (!repo) {
    warn('[release] GITHUB_REPO is not set: using release.snapshot.json (placeholder data).');
    return fromSnapshot(env);
  }
  if (!isValidRepo(repo)) {
    warn('[release] GITHUB_REPO is not in the form owner/name: using release.snapshot.json.');
    return fromSnapshot({});
  }
  const publicHeaders: Record<string, string> = { 'user-agent': 'lintel-web-build' };
  // The token goes to the GitHub API only, never to the (public) asset download.
  const apiHeaders: Record<string, string> = {
    ...publicHeaders,
    accept: 'application/vnd.github+json',
  };
  if (env.GITHUB_TOKEN) apiHeaders.authorization = `Bearer ${env.GITHUB_TOKEN}`;
  const signal = () => AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  try {
    // The same pages as the update feed (up to 5), so both rules see the same list.
    let release: GitHubRelease | undefined;
    for await (const page of releasePages({
      repo,
      token: env.GITHUB_TOKEN,
      fetchImpl: fetchImpl as typeof fetch,
      maxPages: 5,
    })) {
      release = (publishedNewestFirst(page) as GitHubRelease[]).find((r) =>
        uploadedAsset(r, '.dmg'),
      );
      if (release) break;
    }
    if (!release) throw new NoDmgError('no published release has an uploaded .dmg asset');
    const dmg = uploadedAsset(release, '.dmg');
    if (!dmg) throw new NoDmgError('no published release has an uploaded .dmg asset');
    const checksumAsset = uploadedAsset(release, '.dmg.sha256');
    let sha256: string | null = null;
    if (checksumAsset) {
      const checksum = await fetchImpl(checksumAsset.browser_download_url, {
        headers: publicHeaders,
        signal: signal(),
      });
      sha256 = checksum.ok ? parseChecksum(await checksum.text()) : null;
    }
    if (!sha256)
      warn('[release] no usable .dmg.sha256 asset: the install section will hide the SHA line.');
    return {
      repo,
      version: release.tag_name.replace(/^v/, ''),
      publishedAt: release.published_at ?? snapshot.publishedAt,
      dmgUrl: dmg.browser_download_url,
      dmgSizeBytes: dmg.size,
      sha256,
      source: 'github',
    };
  } catch (error) {
    if (env.RELEASE_STRICT === '1' && !(error instanceof NoDmgError)) throw error;
    warn(`[release] ${(error as Error).message}: using release.snapshot.json.`);
    return { ...fromSnapshot(env), repo };
  }
}

export function megabytes(bytes: number): number {
  return Math.max(1, Math.round(bytes / (1024 * 1024)));
}

let memo: Promise<ReleaseInfo> | undefined;
/** One lookup per build, shared by every page. */
export function getRelease(): Promise<ReleaseInfo> {
  memo ??= loadRelease(process.env);
  return memo;
}
