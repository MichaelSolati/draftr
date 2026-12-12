import {describe, expect, it} from 'vitest';

import {
  computeDraftrIndent,
  getEnclosingBlockKind,
  resolveShortcutExpansion,
} from './shortcuts';

describe('draftr shared editor shortcuts', () => {
  it('computes 3-tier indentation levels for entities, methods, and actions', () => {
    expect(computeDraftrIndent('  ')).toBe(2);
    expect(computeDraftrIndent('class OrderService')).toBe(2);
    expect(computeDraftrIndent('  public createOrder(): void')).toBe(4);
    expect(computeDraftrIndent('    calls OrdersDB.insert()')).toBe(4);
    expect(computeDraftrIndent('  public id: string')).toBe(2);
  });

  it('detects enclosing class, ui, and root blocks while skipping comments', () => {
    const lines = [
      '// comment',
      '',
      'class UserService',
      '  public login(): void',
      'ui Dashboard',
      '  ->',
      'db Users',
      '  pk id: uuid',
    ];

    expect(getEnclosingBlockKind(lines, 0)).toBe('root');
    expect(getEnclosingBlockKind(lines, 3)).toBe('class');
    expect(getEnclosingBlockKind(lines, 5)).toBe('ui');
    expect(getEnclosingBlockKind(lines, 7)).toBe('root');
  });

  it('expands +, -, #, and context-aware -> shortcuts at line start', () => {
    expect(resolveShortcutExpansion('  +', 'class')).toEqual({
      startColumn: 2,
      endColumn: 3,
      replacement: 'public ',
    });
    expect(resolveShortcutExpansion('  -', 'class')).toEqual({
      startColumn: 2,
      endColumn: 3,
      replacement: 'private ',
    });
    expect(resolveShortcutExpansion('  #', 'class')).toEqual({
      startColumn: 2,
      endColumn: 3,
      replacement: 'protected ',
    });
    expect(resolveShortcutExpansion('  ->', 'ui')).toEqual({
      startColumn: 2,
      endColumn: 4,
      replacement: 'binds ',
    });
    expect(resolveShortcutExpansion('    ->', 'class')).toEqual({
      startColumn: 4,
      endColumn: 6,
      replacement: 'call ',
    });
    expect(resolveShortcutExpansion('  public +', 'class')).toBeNull();
    expect(resolveShortcutExpansion('  foo', 'class')).toBeNull();
  });
});
