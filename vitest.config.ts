import path from 'path';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'packages/**/*.test.ts',
      'apps/**/*.test.ts',
      'skills/**/*.test.ts',
    ],
    exclude: ['**/dist/**', '**/node_modules/**'],
    coverage: {
      provider: 'v8',
      include: ['skills/**/*.js'],
      thresholds: {
        lines: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@draftr/canvas': path.resolve(
        import.meta.dirname,
        'packages/canvas/src'
      ),
      '@draftr/core': path.resolve(
        import.meta.dirname,
        'packages/core/src'
      ),
      '@draftr/language-service': path.resolve(
        import.meta.dirname,
        'packages/language-service/src'
      ),
      '@draftr/theme': path.resolve(
        import.meta.dirname,
        'packages/theme/src'
      ),
    },
  },
});
