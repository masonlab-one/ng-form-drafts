import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const source = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@masonlab/ng-form-drafts/forms': source('./lib/forms/src/public-api.ts'),
      '@masonlab/ng-form-drafts/router': source('./lib/router/src/public-api.ts'),
      '@masonlab/ng-form-drafts/indexeddb': source('./lib/indexeddb/src/public-api.ts'),
      '@masonlab/ng-form-drafts': source('./lib/src/public-api.ts'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.ts'],
    include: ['lib/**/*.spec.ts'],
  },
});
