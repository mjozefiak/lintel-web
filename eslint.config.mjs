import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { files: ['**/*.cjs'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
  globalIgnores([
    '.next/**',
    'out/**',
    'node_modules/**',
    'next-env.d.ts',
    '.ai/**',
    '.agents/**',
    '.claude/**',
    'docs/prototype/**',
    'docs/redesign/prototypes/**',
    'docs/redesign/mascot*/**',
    '.lighthouseci/**',
    'playwright-report/**',
    'test-results/**',
  ]),
]);
