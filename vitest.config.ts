import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { unitTestInclude } from './scripts/lib/site-test-paths.mjs';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./', import.meta.url)) } },
  test: { include: [unitTestInclude], environment: 'node' },
});
