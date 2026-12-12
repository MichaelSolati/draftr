import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

// https://vite.dev/config/
export default defineConfig({
  base: './',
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
  server: {
    port: 5173,
    host: true,
  },
});
