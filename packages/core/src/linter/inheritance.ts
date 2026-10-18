import type {ArchitectureLintIssue, ClassSpec} from '../types';

export function checkInheritanceHierarchy(
  classes: ClassSpec[],
  knownClassNames: Set<string>
): ArchitectureLintIssue[] {
  const issues: ArchitectureLintIssue[] = [];

  // 1. Unresolved Inheritance & Interface Target Check
  for (const cls of classes) {
    if (cls.superClass && !knownClassNames.has(cls.superClass)) {
      issues.push({
        id: `missing-superclass-${cls.name}-${cls.superClass}`,
        severity: 'error',
        title: 'Unresolved Inheritance Target',
        description: `Class "${cls.name}" extends non-existent class "${cls.superClass}"`,
        affectedEntityId: cls.id,
      });
    }

    if (cls.interfaces) {
      for (const iface of cls.interfaces) {
        if (!knownClassNames.has(iface)) {
          issues.push({
            id: `missing-interface-${cls.name}-${iface}`,
            severity: 'error',
            title: 'Unresolved Interface Target',
            description: `Class "${cls.name}" implements non-existent interface "${iface}"`,
            affectedEntityId: cls.id,
          });
        }
      }
    }
  }

  // 2. Circular Inheritance Detector
  const inheritanceGraph = new Map<string, string | undefined>();
  for (const cls of classes) {
    if (cls.superClass) {
      inheritanceGraph.set(cls.name, cls.superClass);
    }
  }

  const reportedCycles = new Set<string>();
  for (const cls of classes) {
    const chain: string[] = [];
    let curr: string | undefined = cls.name;
    const seen = new Set<string>();

    while (curr && inheritanceGraph.has(curr)) {
      if (seen.has(curr)) {
        const cycleKey = [...chain, curr].sort().join('-');
        if (!reportedCycles.has(cycleKey)) {
          reportedCycles.add(cycleKey);
          issues.push({
            id: `circular-inheritance-${cls.name}`,
            severity: 'error',
            title: 'Circular Inheritance Chain',
            description: `Circular inheritance hierarchy detected: ${[...chain, curr].join(' ➔ ')}`,
            affectedEntityId: cls.id,
          });
        }
        break;
      }
      seen.add(curr);
      chain.push(curr);
      curr = inheritanceGraph.get(curr);
    }
  }

  return issues;
}
