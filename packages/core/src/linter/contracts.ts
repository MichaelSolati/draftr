import type {ArchitectureLintIssue, ClassSpec} from '../types';

export function checkInterfaceContracts(
  classes: ClassSpec[]
): ArchitectureLintIssue[] {
  const issues: ArchitectureLintIssue[] = [];

  const interfaceMap = new Map<string, ClassSpec>();
  for (const cls of classes) {
    if (cls.kind === 'interface') {
      interfaceMap.set(cls.name, cls);
    }
  }

  for (const cls of classes) {
    if (cls.interfaces && cls.kind !== 'interface') {
      const implementedMethods = new Set(cls.methods.map(m => m.name));
      for (const ifaceName of cls.interfaces) {
        const ifaceSpec = interfaceMap.get(ifaceName);
        if (ifaceSpec) {
          for (const requiredMethod of ifaceSpec.methods) {
            if (!implementedMethods.has(requiredMethod.name)) {
              issues.push({
                id: `missing-contract-method-${cls.name}-${ifaceName}-${requiredMethod.name}`,
                severity: 'warning',
                title: 'Interface Contract Violation',
                description: `Class "${cls.name}" is missing required method "${requiredMethod.name}()" declared by interface "${ifaceName}"`,
                affectedEntityId: cls.id,
              });
            }
          }
        }
      }
    }
  }

  return issues;
}
