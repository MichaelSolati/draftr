import path from 'node:path';

import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    exclude: ['dist/**', 'node_modules/**', 'coverage/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts'],
      thresholds: {
        lines: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@draftr/core': path.resolve(
        import.meta.dirname,
        '../../packages/core/src'
      ),
      '@draftr/language-service': path.resolve(
        import.meta.dirname,
        '../../packages/language-service/src'
      ),
      '@draftr/theme': path.resolve(
        import.meta.dirname,
        '../../packages/theme/src'
      ),
    },
  },
});
