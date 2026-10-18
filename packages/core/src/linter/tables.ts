import type {ArchitectureLintIssue, TableSpec} from '../types';

export function checkTableForeignKeys(
  tables: TableSpec[] | undefined,
  knownTableNames: Set<string>
): ArchitectureLintIssue[] {
  const issues: ArchitectureLintIssue[] = [];
  if (!tables) return issues;

  for (const tbl of tables) {
    for (const col of tbl.columns) {
      if (col.references && !knownTableNames.has(col.references.table)) {
        issues.push({
          id: `missing-fk-table-${tbl.name}-${col.references.table}`,
          severity: 'error',
          title: 'Unresolved Foreign Key Table',
          description: `Column "${tbl.name}.${col.name}" references non-existent table "${col.references.table}"`,
          affectedEntityId: tbl.id,
        });
      }
    }
  }

  return issues;
}
