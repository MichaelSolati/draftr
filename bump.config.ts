import {defineConfig} from 'bumpp';

export default defineConfig({
  files: [
    'package.json',
    'package-lock.json',
    'packages/*/package.json',
    'apps/*/package.json',
    '.claude-plugin/marketplace.json',
    'skills/draftr/SKILL.md',
  ],
  all: true,
  execute: 'npm run fix:syncpack && npm install --package-lock-only --ignore-scripts',
});
