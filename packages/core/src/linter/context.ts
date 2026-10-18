import type {ArchitectureProject} from '../types';

export interface EntityLookupContext {
  knownClassNames: Set<string>;
  knownTableNames: Set<string>;
  knownEventNames: Set<string>;
  knownStateNames: Set<string>;
  knownFunctionNames: Set<string>;
  knownApiNames: Set<string>;
  knownUIComponentNames: Set<string>;
  allEntityNames: Set<string>;
}

export function createEntityContext(
  project: ArchitectureProject
): EntityLookupContext {
  const knownClassNames = new Set(project.classes.map(c => c.name));
  const knownTableNames = new Set((project.tables || []).map(t => t.name));
  const knownEventNames = new Set((project.events || []).map(e => e.name));
  const knownStateNames = new Set((project.states || []).map(s => s.name));
  const knownFunctionNames = new Set(
    (project.functions || []).map(f => f.name)
  );
  const knownApiNames = new Set(
    (project.apiRoutes || []).flatMap(r => [r.path, r.id])
  );
  const knownUIComponentNames = new Set(
    (project.uiComponents || []).map(u => u.name)
  );

  const allEntityNames = new Set([
    ...knownClassNames,
    ...knownTableNames,
    ...knownEventNames,
    ...knownStateNames,
    ...knownFunctionNames,
    ...knownApiNames,
    ...knownUIComponentNames,
  ]);

  return {
    knownClassNames,
    knownTableNames,
    knownEventNames,
    knownStateNames,
    knownFunctionNames,
    knownApiNames,
    knownUIComponentNames,
    allEntityNames,
  };
}
