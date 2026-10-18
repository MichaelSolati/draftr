import type {ArchitectureLintIssue, ClassSpec} from '../types';

export function detectCircularDependencies(
  classes: ClassSpec[],
  knownClassNames: Set<string>
): ArchitectureLintIssue[] {
  const issues: ArchitectureLintIssue[] = [];

  const adjacencyList = new Map<string, string[]>();
  for (const cls of classes) {
    const targets: string[] = [];
    for (const meth of cls.methods) {
      if (meth.calls) {
        for (const call of meth.calls) {
          if (
            knownClassNames.has(call.targetClass) &&
            call.targetClass !== cls.name
          ) {
            targets.push(call.targetClass);
          }
        }
      }
    }
    adjacencyList.set(cls.name, targets);
  }

  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  function detectCycle(current: string, path: string[]) {
    visited.add(current);
    recursionStack.add(current);

    const neighbors = adjacencyList.get(current) || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        detectCycle(neighbor, [...path, neighbor]);
      } else if (recursionStack.has(neighbor)) {
        const currentCls = classes.find(c => c.name === current);
        issues.push({
          id: `cycle-${current}-${neighbor}`,
          severity: 'warning',
          title: 'Circular Dependency Detected',
          description: `Circular call chain detected: ${[...path, neighbor].join(' ➔ ')}`,
          affectedEntityId: currentCls ? currentCls.id : `entity-${current}`,
        });
      }
    }
    recursionStack.delete(current);
  }

  for (const cls of classes) {
    if (!visited.has(cls.name)) {
      detectCycle(cls.name, [cls.name]);
    }
  }

  return issues;
}
