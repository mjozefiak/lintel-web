import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll } from 'vitest';
import { loadRelease, type ReleaseFetch } from '@/lib/release';
import { writeSelection } from '../../../scripts/lib/lookup.mjs';

const dirs: string[] = [];
afterAll(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A path for a selection file in a fresh temporary directory, so no test reads another's. */
export function selectionFile(): string {
  const dir = mkdtempSync(join(tmpdir(), 'lintel-selection-'));
  dirs.push(dir);
  return join(dir, 'selection.json');
}

type Env = Record<string, string | undefined>;

/**
 * What a build does before `next build`: one lookup into a file of its own. `log` receives what the
 * lookup prints (such as the warning for an older release it passes over).
 */
export async function lookup(
  env: Env,
  fetchImpl: ReleaseFetch,
  log: (message: string) => void = () => {},
): Promise<Env> {
  const built = { ...env, RELEASE_SELECTION_FILE: selectionFile() };
  await writeSelection(built, { fetchImpl, log });
  return built;
}

/** The lookup followed by the download reader, as in a build. */
export async function buildRelease(env: Env, fetchImpl: ReleaseFetch, warn?: (m: string) => void) {
  return loadRelease(await lookup(env, fetchImpl), warn);
}
