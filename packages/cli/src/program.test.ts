import {mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {afterEach, describe, expect, it, vi} from 'vitest';

import {buildProgram} from './program';

function run(...args: string[]): Promise<{out: string; code: number}> {
  let out = '';
  vi.spyOn(process.stdout, 'write').mockImplementation(chunk => {
    out += chunk;
    return true;
  });
  process.exitCode = 0;
  return buildProgram()
    .parseAsync(args, {from: 'user'})
    .then(() => ({out, code: Number(process.exitCode ?? 0)}));
}

function spec(text: string): string {
  const file = path.join(
    mkdtempSync(path.join(tmpdir(), 'draftr-')),
    'a.draftr'
  );
  writeFileSync(file, text);
  return file;
}

afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = 0;
});

describe('draftr CLI', () => {
  it('check exits 0 with JSON for a valid spec', async () => {
    const {out, code} = await run('check', spec('db Users\n  pk id: uuid\n'));
    expect(JSON.parse(out).ok).toBe(true);
    expect(code).toBe(0);
  });

  it('check exits 1 for an invalid spec', async () => {
    const {out, code} = await run('check', spec('nonsense'));
    expect(JSON.parse(out).ok).toBe(false);
    expect(code).toBe(1);
  });

  it('inspect prints entities and diagrams', async () => {
    const {out} = await run('inspect', spec('db Users\n  pk id: uuid\n'));
    expect(JSON.parse(out).tables[0].name).toBe('Users');
  });

  it('export prints a Mermaid diagram', async () => {
    const {out} = await run(
      'export',
      spec('db Users\n  pk id: uuid\n'),
      '-f',
      'mermaid-er'
    );
    expect(out).toContain('erDiagram');
  });

  it('export rejects unknown formats', async () => {
    await expect(
      run('export', spec('db Users\n  pk id: uuid\n'), '-f', 'png')
    ).rejects.toThrow('Unknown format');
  });

  it('import converts a graphify graph to a draftr spec', async () => {
    const file = spec(
      JSON.stringify({
        nodes: [
          {
            id: 'a',
            label: 'Thing',
            file_type: 'code',
            _callable_class: true,
            community_name: 'c',
            source_file: 'a.ts',
          },
        ],
        links: [],
      })
    );
    const {out, code} = await run('import', file);
    expect(out).toContain('class Thing');
    expect(code).toBe(0);
  });
});
