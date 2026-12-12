import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'draftr-raw',
      transform(code, id) {
        if (id.endsWith('.draftr')) {
          return {code: `export default ${JSON.stringify(code)};`, map: null};
        }
        return null;
      },
    },
  ],
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/vite-env.d.ts',
        'src/test/**',
        '**/*.test.{ts,tsx}',
      ],
      thresholds: {
        lines: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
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
