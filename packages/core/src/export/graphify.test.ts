import {describe, expect, it} from 'vitest';

import {parseOutline} from '../parser';
import {graphifyToDraftr} from './graphify';

const cls = (
  id: string,
  label: string,
  community = 'a',
  file = `${id}.ts`
) => ({
  id,
  label,
  file_type: 'code',
  _callable_class: true,
  community_name: community,
  source_file: file,
  source_location: 'L1',
});
const fn = (id: string, label: string, file = 'src/svc.ts') => ({
  id,
  label,
  file_type: 'code',
  _callable: true,
  source_file: file,
  source_location: 'L9',
});

const graph = {
  nodes: [
    cls('base', 'Base', 'a', 'src/base.ts'),
    cls('svc', 'Service', 'a', 'src/svc.ts'),
    cls('repo', 'Repo', 'b', 'lib/repo.ts'),
    cls('dup', 'Repo', 'b', 'lib/other.ts'),
    cls('dep', 'Helper', 'b', 'lib/helper.ts'),
    cls('model', 'Model', 'b', 'lib/model.ts'),
    fn('run', '.run()'),
    fn('load', '.load()', 'lib/repo.ts'),
    fn('util', 'util()', 'lib/util.ts'),
    fn('main', 'main()', 'src/main.ts'),
    {id: 'doc', label: 'Notes', file_type: 'document', source_file: 'N.md'},
    {id: 'f1', label: 'svc.ts', file_type: 'code', source_file: 'src/svc.ts'},
    {id: 'pkg', label: 'react', file_type: 'concept', source_file: 'react'},
    {
      id: 'sem',
      label: 'Ghost',
      file_type: 'code',
      _callable_class: true,
      _origin: 'semantic',
    },
  ],
  links: [
    {source: 'svc', target: 'base', relation: 'extends'},
    {source: 'svc', target: 'run', relation: 'method'},
    {source: 'repo', target: 'load', relation: 'method'},
    {source: 'run', target: 'load', relation: 'calls'},
    {source: 'svc', target: 'dep', relation: 'references'},
    {source: 'svc', target: 'model', relation: 'references', context: 'field'},
    {source: 'main', target: 'util', relation: 'calls'},
    {source: 'run', target: 'util', relation: 'calls'},
    {source: 'doc', target: 'svc', relation: 'references'},
    {source: 'f1', target: 'base', relation: 'imports_from'},
    {source: 'f1', target: 'pkg', relation: 'imports'},
    {source: 'main', target: 'sem', relation: 'calls', confidence: 'INFERRED'},
  ],
};

describe('graphifyToDraftr', () => {
  it('maps classes, extends, methods, calls, and dependencies', () => {
    const {text} = graphifyToDraftr(graph, {groupBy: 'community'});
    expect(text).toContain('class Service extends Base');
    expect(text).toContain(
      '  run(): void\n    call ::util\n    call Repo_repo.load'
    );
    expect(text).toContain('// depends on Helper');
    expect(text).not.toContain('Notes');
    expect(text.indexOf('community: a')).toBeLessThan(
      text.indexOf('community: b')
    );
  });

  it('emits functions, calls between them, and calls from methods', () => {
    const {text} = graphifyToDraftr(graph);
    expect(text).toContain('function main(): void\n  call ::util');
    expect(text).toContain('    call ::util');
  });

  it('turns field references into typed properties', () => {
    expect(graphifyToDraftr(graph).text).toContain('  model: Model');
  });

  it('anchors entities and members to source locations', () => {
    const {text} = graphifyToDraftr(graph);
    expect(text).toContain(
      '// src/svc.ts:L1\n// documented in N.md\nclass Service'
    );
    expect(text).toContain('  // L9\n  run(): void');
  });

  it('groups by file and lists internal imports', () => {
    const {text} = graphifyToDraftr(graph);
    expect(text).toContain('// file: src/svc.ts\n// imports: src/base.ts');
  });

  it('lists external packages only when asked', () => {
    expect(graphifyToDraftr(graph).text).not.toContain('external');
    expect(graphifyToDraftr(graph, {includeExternal: true}).text).toContain(
      '// external: react'
    );
  });

  it('skips semantic nodes and inferred links unless included', () => {
    expect(graphifyToDraftr(graph).text).not.toContain('Ghost');
    const text = graphifyToDraftr(graph, {includeInferred: true}).text;
    expect(text).toContain('class Ghost');
    expect(text).toContain('// depends on Ghost');
  });

  it('produces text the parser accepts', () => {
    const text = graphifyToDraftr(graph, {includeExternal: true}).text;
    const {diagnostics} = parseOutline(text);
    expect(diagnostics.filter(d => d.severity === 'error')).toEqual([]);
  });

  it('renames duplicate names and warns', () => {
    const {text, warnings} = graphifyToDraftr(graph);
    expect(text).toContain('class Repo_repo');
    expect(warnings).toHaveLength(1);
  });

  it('filters by community and path', () => {
    expect(graphifyToDraftr(graph, {community: ['b']}).text).not.toContain(
      'Service'
    );
    const byPath = graphifyToDraftr(graph, {path: 'src/'}).text;
    expect(byPath).toContain('Base');
    expect(byPath).not.toContain('Repo');
  });

  it('keeps the first of several bases', () => {
    const {text, warnings} = graphifyToDraftr({
      nodes: [cls('a', 'A'), cls('b', 'B'), cls('c', 'C')],
      links: [
        {source: 'a', target: 'b', relation: 'extends'},
        {source: 'a', target: 'c', relation: 'extends'},
      ],
    });
    expect(text).toContain('class A extends B');
    expect(warnings[0]).toContain('several bases');
  });

  it('returns empty text for an empty graph and throws on bad input', () => {
    expect(graphifyToDraftr({nodes: [], links: []}).text).toBe('');
    expect(() => graphifyToDraftr({})).toThrow('Not a graphify graph');
  });
});
