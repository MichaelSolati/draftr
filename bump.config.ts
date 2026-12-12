import {execSync} from 'node:child_process';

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
  execute: () => {
    execSync('npm run fix:syncpack', {stdio: 'inherit'});
    execSync('npm install --package-lock-only --ignore-scripts', {
      stdio: 'inherit',
    });
  },
});
