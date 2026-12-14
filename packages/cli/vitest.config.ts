import path from 'path';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    exclude: ['dist/**', 'node_modules/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['**/*.test.ts', 'dist/**', '**/*.d.ts', 'src/index.ts'],
    },
  },
  resolve: {
    alias: {
      '@draftr/core': path.resolve(import.meta.dirname, '../core/src'),
    },
  },
});
