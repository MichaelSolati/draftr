import path from 'node:path';

import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['dist/**', 'node_modules/**', 'coverage/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/**/*.d.ts',
        'src/webview/client/main.tsx',
      ],
      thresholds: {
        lines: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@draftr/canvas': path.resolve(
        import.meta.dirname,
        '../../packages/canvas/src'
      ),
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
