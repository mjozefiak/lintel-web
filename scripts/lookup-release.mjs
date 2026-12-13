// Runs before `next build` (see the `build` and `dev` scripts): the one release lookup of a build.
import { writeSelection } from './lib/lookup.mjs';

try {
  await writeSelection(process.env);
} catch (error) {
  console.error(`[release] ${error.message}: the build stops (RELEASE_STRICT=1).`);
  process.exit(1);
}
