import fs from 'node:fs';
import path from 'node:path';

import {parseOutline} from '@draftr/core';
import {describe, expect, it} from 'vitest';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
const SKILL_REF_PATH = path.join(
  REPO_ROOT,
  'skills/draftr/references/dsl-reference.md'
);
const DOCS_DIR = path.join(REPO_ROOT, 'apps/docs/docs');
const GRAMMAR_PATH = path.join(
  REPO_ROOT,
  'packages/core/src/grammar/draftr.grammar'
);

function collectMarkdownFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(fullPath));
    } else if (entry.isFile() && /\.(md|mdx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function extractDraftrCodeBlocks(
  markdown: string
): Array<{info: string; code: string}> {
  const blocks: Array<{info: string; code: string}> = [];
  const regex = /^```draftr(?:[ \t]+([^\n]*))?\n([\s\S]*?)^```/gm;
  let match: RegExpExecArray | null = regex.exec(markdown);
  while (match !== null) {
    blocks.push({info: (match[1] ?? '').trim(), code: match[2]});
    match = regex.exec(markdown);
  }
  return blocks;
}

describe('documentation and skill reference synchronization', () => {
  it('parses every draftr code block in skills/draftr and apps/docs with zero syntax diagnostics', () => {
    const files = [SKILL_REF_PATH, ...collectMarkdownFiles(DOCS_DIR)];
    const failures: string[] = [];
    let validatedBlocks = 0;

    for (const filePath of files) {
      const content = fs.readFileSync(filePath, 'utf8');
      const blocks = extractDraftrCodeBlocks(content);
      const relPath = path.relative(REPO_ROOT, filePath);

      blocks.forEach((block, index) => {
        if (
          block.info.includes('shortcut-input') ||
          block.info.includes('fragment')
        ) {
          return;
        }
        validatedBlocks++;
        const parsed = parseOutline(block.code);
        if (parsed.diagnostics.length > 0) {
          failures.push(
            `${relPath} [block #${index + 1}]: ${parsed.diagnostics
              .map(d => `line ${d.line}: ${d.message}`)
              .join('; ')}`
          );
        }
      });
    }

    expect(validatedBlocks).toBeGreaterThan(10);
    expect(failures).toEqual([]);
  });

  it('documents every core entity keyword from draftr.grammar in skills/draftr/references/dsl-reference.md', () => {
    const grammar = fs.readFileSync(GRAMMAR_PATH, 'utf8');
    const skillRef = fs.readFileSync(SKILL_REF_PATH, 'utf8');

    const expectedKeywords = [
      'class',
      'abstract',
      'interface',
      'type',
      'function',
      'ui',
      'db',
      'api',
      'event',
      'state',
    ];

    for (const keyword of expectedKeywords) {
      expect(grammar).toContain(`kw<"${keyword}">`);
      expect(skillRef).toContain(`\`${keyword}`);
    }
  });
});
