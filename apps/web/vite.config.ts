import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'path';
import {defineConfig} from 'vite';

const DOCS_BUILD_DIR = path.resolve(import.meta.dirname, '../docs/build');
const LLMS_FILES = ['llms.txt', 'llms-full.txt'] as const;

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
    {
      name: 'draftr-llms-txt',
      configureServer(server) {
        for (const fileName of LLMS_FILES) {
          server.middlewares.use(`/${fileName}`, (_req, res) => {
            const filePath = path.join(DOCS_BUILD_DIR, fileName);
            if (!fs.existsSync(filePath)) {
              res.statusCode = 404;
              res.end(`Run "npm run docs:build" to generate ${fileName}.`);
              return;
            }
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end(fs.readFileSync(filePath, 'utf8'));
          });
        }
      },
      generateBundle() {
        for (const fileName of LLMS_FILES) {
          const filePath = path.join(DOCS_BUILD_DIR, fileName);
          if (fs.existsSync(filePath)) {
            this.emitFile({
              type: 'asset',
              fileName,
              source: fs.readFileSync(filePath, 'utf8'),
            });
          }
        }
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
