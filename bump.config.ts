import {defineConfig} from 'bumpp';

export default defineConfig({
  files: ['package.json', 'package-lock.json'],
  all: true,
  execute: 'npm install --package-lock-only --ignore-scripts',
});
