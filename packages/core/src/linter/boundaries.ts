import type {ArchitectureLintIssue, UIComponentSpec} from '../types';

export function checkLayerBoundaries(
  uiComponents: UIComponentSpec[] | undefined,
  knownTableNames: Set<string>,
  knownClassNames: Set<string>
): ArchitectureLintIssue[] {
  const issues: ArchitectureLintIssue[] = [];
  if (!uiComponents) return issues;

  for (const ui of uiComponents) {
    for (const bound of ui.boundLogicEntities) {
      if (knownTableNames.has(bound) && !knownClassNames.has(bound)) {
        issues.push({
          id: `ui-db-leak-${ui.name}-${bound}`,
          severity: 'warning',
          title: 'Architectural Layer Boundary Violation',
          description: `UI Component "${ui.name}" binds directly to database table "${bound}". Consider wrapping in a Service.`,
          affectedEntityId: ui.id,
        });
      }
    }
  }

  return issues;
}
