import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('tables parsing', () => {
  it('parses tables with column constraints and foreign keys', () => {
    const code = `
db users
  pk id: string
  unique email: string
  organization_id?: Organization.id
  fk role_id: string fk -> Role.id
  default index status: string
  nullable bio?: string
`;
    const result = parseOutline(code);

    expect(result.tables).toHaveLength(1);
    const table = result.tables[0];
    expect(table.name).toBe('users');
    expect(table.columns).toHaveLength(6);

    const idCol = table.columns[0];
    expect(idCol.name).toBe('id');
    expect(idCol.isPrimary).toBe(true);
    expect(idCol.isUnique).toBe(true);

    const emailCol = table.columns[1];
    expect(emailCol.isUnique).toBe(true);

    const orgCol = table.columns[2];
    expect(orgCol.isForeignKey).toBe(true);
    expect(orgCol.references).toEqual({table: 'Organization', column: 'id'});

    const roleCol = table.columns[3];
    expect(roleCol.isForeignKey).toBe(true);
    expect(roleCol.references).toEqual({table: 'Role', column: 'id'});

    const statusCol = table.columns[4];
    expect(statusCol.isIndexed).toBe(true);
    expect(statusCol.defaultValue).toBe('default');

    const bioCol = table.columns[5];
    expect(bioCol.isNullable).toBe(true);

    const fkEdges = result.connections.filter(c => c.type === 'foreignKey');
    expect(fkEdges.length).toBeGreaterThanOrEqual(2);
  });
});
