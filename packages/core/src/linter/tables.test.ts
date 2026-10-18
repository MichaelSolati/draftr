import {describe, expect, it} from 'vitest';

import type {TableSpec} from '../types';
import {checkTableForeignKeys} from './tables';

describe('checkTableForeignKeys', () => {
  it('detects unresolved foreign key references', () => {
    const tables: TableSpec[] = [
      {
        id: 'tbl-orders',
        name: 'Orders',
        columns: [
          {name: 'id', type: 'string', isPrimary: true},
          {
            name: 'user_id',
            type: 'string',
            references: {table: 'MissingUsers', column: 'id'},
          },
        ],
      },
    ];

    const knownTableNames = new Set(['Orders']);
    const issues = checkTableForeignKeys(tables, knownTableNames);

    expect(issues.length).toBe(1);
    expect(issues[0].title).toBe('Unresolved Foreign Key Table');
    expect(issues[0].description).toContain('MissingUsers');
    expect(issues[0].affectedEntityId).toBe('tbl-orders');
  });

  it('permits valid foreign key references pointing to existing tables', () => {
    const tables: TableSpec[] = [
      {
        id: 'tbl-orders',
        name: 'Orders',
        columns: [
          {name: 'id', type: 'string', isPrimary: true},
          {
            name: 'user_id',
            type: 'string',
            references: {table: 'Users', column: 'id'},
          },
        ],
      },
      {
        id: 'tbl-users',
        name: 'Users',
        columns: [{name: 'id', type: 'string', isPrimary: true}],
      },
    ];

    const knownTableNames = new Set(['Orders', 'Users']);
    const issues = checkTableForeignKeys(tables, knownTableNames);

    expect(issues).toEqual([]);
  });

  it('handles undefined or empty tables', () => {
    expect(checkTableForeignKeys(undefined, new Set())).toEqual([]);
    expect(checkTableForeignKeys([], new Set())).toEqual([]);
  });
});
