import {describe, expect, it} from 'vitest';

import {analyze} from './spec';

const VALID = 'db Users\n  pk id: uuid\n\ndb Orders\n  fk user_id: Users.id\n';

describe('analyze', () => {
  it('passes a valid spec', () => {
    const result = analyze(VALID);
    expect(result.ok).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.project.tables).toHaveLength(2);
  });

  it('fails on syntax errors with line numbers', () => {
    const result = analyze('this is not draftr');
    expect(result.ok).toBe(false);
    expect(result.diagnostics[0]).toMatchObject({line: 1, severity: 'error'});
  });

  it('fails on architecture lint errors', () => {
    const result = analyze('db Orders\n  fk user_id: Missing.id\n');
    expect(result.ok).toBe(false);
    expect(result.diagnostics).toEqual([]);
    expect(result.architectureIssues[0].id).toContain('missing-fk-table');
  });
});
