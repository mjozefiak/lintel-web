// Runs before `next build` (see the `build` and `dev` scripts): the one release lookup of a build.
import { createRequire } from 'node:module';
import { writeSelection } from './lib/lookup.mjs';

// The `.env*` files Next is about to read, loaded its way. `@next/env` ships with `next`; pnpm does
// not link it at the root, so it is resolved from there.
const require = createRequire(import.meta.url);
const { loadEnvConfig } = createRequire(require.resolve('next/package.json'))('@next/env');
loadEnvConfig(process.cwd(), process.argv.includes('--dev'));

try {
  await writeSelection(process.env);
} catch (error) {
  console.error(`[release] ${error.message}: the build stops (RELEASE_STRICT=1).`);
  process.exit(1);
}
