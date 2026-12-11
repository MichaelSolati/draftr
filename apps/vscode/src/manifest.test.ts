import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {draftrTokens} from '@draftr/theme';
import {describe, expect, it} from 'vitest';
import type * as vscode from 'vscode';

import {buildVSCodeTheme, writeVSCodeThemes} from '../scripts/build-themes.mjs';
import {activate, deactivate} from './extension';

const EXTENSION_ROOT = path.resolve(import.meta.dirname, '..');

function readJson<T>(filePath: string): T {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as T;
}

describe('draftr VS Code extension scaffold', () => {
  it('declares valid extension metadata, contributed paths, and pure-spec commands', () => {
    const manifest = readJson<{
      name: string;
      displayName: string;
      activationEvents?: string[];
      contributes: {
        languages: Array<{
          id: string;
          extensions: string[];
          configuration: string;
        }>;
        grammars: Array<{language: string; scopeName: string; path: string}>;
        commands: Array<{command: string; category: string}>;
        menus: {commandPalette: Array<{command: string}>};
        themes: Array<{label: string; uiTheme: string; path: string}>;
      };
    }>(path.join(EXTENSION_ROOT, 'package.json'));

    expect(manifest.name).toBe('draftr-vscode');
    expect(manifest.displayName).toBe('draftr');
    expect(manifest.activationEvents).toBeUndefined();

    const commandIds = manifest.contributes.commands.map(c => c.command);
    expect(commandIds).toEqual(['draftr.openPreview']);
    expect(manifest.contributes.commands[0].category).toBe('draftr');
    expect(
      manifest.contributes.menus.commandPalette.map(c => c.command)
    ).toEqual(['draftr.openPreview']);

    const staticPaths = [
      ...manifest.contributes.languages.map(l => l.configuration),
      ...manifest.contributes.grammars.map(g => g.path),
    ];
    staticPaths.forEach(relPath => {
      expect(fs.existsSync(path.join(EXTENSION_ROOT, relPath))).toBe(true);
    });

    expect(manifest.contributes.themes.map(t => t.path)).toEqual([
      './dist/themes/draftr-dark-color-theme.json',
      './dist/themes/draftr-light-color-theme.json',
    ]);
  });

  it('compiles all language configuration and TextMate grammar patterns', () => {
    const langConfig = readJson<{
      comments: {lineComment: {comment: string}};
      indentationRules: {
        increaseIndentPattern: string;
        decreaseIndentPattern: string;
      };
      wordPattern: string;
    }>(path.join(EXTENSION_ROOT, 'language-configuration.json'));

    expect(langConfig.comments.lineComment.comment).toBe('//');

    const increaseRe = new RegExp(
      langConfig.indentationRules.increaseIndentPattern
    );
    const decreaseRe = new RegExp(
      langConfig.indentationRules.decreaseIndentPattern
    );
    expect(() => new RegExp(langConfig.wordPattern)).not.toThrow();
    expect(increaseRe.test('abstract class BaseService')).toBe(true);
    expect(increaseRe.test('table Orders')).toBe(true);
    expect(decreaseRe.test('ui LoginForm')).toBe(true);

    const grammar = readJson<{
      scopeName: string;
      repository: Record<string, {patterns: Array<{match?: string}>}>;
    }>(path.join(EXTENSION_ROOT, 'syntaxes/draftr.tmLanguage.json'));

    expect(grammar.scopeName).toBe('source.draftr');

    const compiledByGroup: Record<string, RegExp[]> = {};
    Object.entries(grammar.repository).forEach(([group, def]) => {
      compiledByGroup[group] = def.patterns
        .filter((p): p is {match: string} => typeof p.match === 'string')
        .map(p => new RegExp(p.match));
    });

    expect(
      compiledByGroup.declarations.some(re => re.test('table Orders'))
    ).toBe(true);
    expect(
      compiledByGroup.actions.some(re => re.test('  binds AuthService'))
    ).toBe(true);
    expect(
      compiledByGroup.actions.some(re => re.test('  render ui.Button'))
    ).toBe(true);
    expect(
      compiledByGroup.actions.some(re => re.test('    calls Repo.save()'))
    ).toBe(true);
    expect(compiledByGroup.db_modifiers.some(re => re.test('  pk id'))).toBe(
      true
    );
    expect(
      compiledByGroup.http_verbs.some(re => re.test('  POST /login'))
    ).toBe(true);
  });

  it('generates dark and light VS Code theme JSON files from @draftr/theme tokens', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'draftr-themes-'));
    try {
      const files = writeVSCodeThemes(tmpDir);
      expect(files).toEqual([
        'draftr-dark-color-theme.json',
        'draftr-light-color-theme.json',
      ]);

      expect(
        readJson(path.join(tmpDir, 'draftr-dark-color-theme.json'))
      ).toEqual({
        name: 'draftr Dark',
        type: 'dark',
        semanticHighlighting: true,
        semanticTokenColors: {
          keyword: draftrTokens.dark.verb,
          modifier: draftrTokens.dark.modifier,
          variable: draftrTokens.dark.name,
          function: draftrTokens.dark.name_fn,
          type: draftrTokens.dark.type,
          class: draftrTokens.dark.object_type,
          string: draftrTokens.dark.string,
          namespace: draftrTokens.dark.target,
          enum: draftrTokens.dark.object_type,
          interface: draftrTokens.dark.object_type,
        },
      });
      expect(
        readJson(path.join(tmpDir, 'draftr-light-color-theme.json'))
      ).toEqual(buildVSCodeTheme('light'));
      expect(buildVSCodeTheme()).toEqual(buildVSCodeTheme('dark'));
    } finally {
      fs.rmSync(tmpDir, {recursive: true, force: true});
    }
  });

  it('exports activate and deactivate lifecycle hooks', () => {
    expect(() =>
      activate({} as unknown as vscode.ExtensionContext)
    ).not.toThrow();
    expect(() => deactivate()).not.toThrow();
  });
});
