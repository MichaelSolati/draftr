import fs from 'node:fs';
import path from 'node:path';

import {draftrTokens} from '@draftr/theme';

/**
 * Builds a VS Code semantic color theme object from `@draftr/theme` design tokens.
 *
 * @param {'dark' | 'light'} [mode='dark'] Color theme polarity.
 * @returns {{name: string, type: 'dark' | 'light', semanticHighlighting: boolean, semanticTokenColors: Record<string, string>}} VS Code theme JSON payload.
 */
export function buildVSCodeTheme(mode = 'dark') {
  const isDark = mode === 'dark';
  const tokens = isDark ? draftrTokens.dark : draftrTokens.light;

  return {
    name: isDark ? 'draftr Dark' : 'draftr Light',
    type: mode,
    semanticHighlighting: true,
    semanticTokenColors: {
      keyword: tokens.verb,
      modifier: tokens.modifier,
      variable: tokens.name,
      function: tokens.name_fn,
      type: tokens.type,
      class: tokens.object_type,
      string: tokens.string,
      namespace: tokens.target,
      enum: tokens.object_type,
      interface: tokens.object_type,
    },
  };
}

/**
 * Writes VS Code dark and light theme JSON files derived from `@draftr/theme`
 * into `outDir`.
 *
 * @param {string} [outDir] Destination directory for theme JSON files.
 * @returns {string[]} Written file names.
 */
export function writeVSCodeThemes(
  outDir = path.resolve(process.cwd(), 'dist', 'themes')
) {
  fs.mkdirSync(outDir, {recursive: true});
  const entries = [
    ['draftr-dark-color-theme.json', buildVSCodeTheme('dark')],
    ['draftr-light-color-theme.json', buildVSCodeTheme('light')],
  ];

  entries.forEach(([filename, theme]) => {
    fs.writeFileSync(
      path.join(outDir, filename),
      `${JSON.stringify(theme, null, 2)}\n`
    );
  });

  return entries.map(([filename]) => filename);
}

const isCli =
  process.argv.includes('--write') ||
  (Boolean(process.argv[1]) &&
    path.resolve(process.argv[1]) === import.meta.filename);

if (isCli) {
  writeVSCodeThemes();
}
