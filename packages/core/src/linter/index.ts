import type {ArchitectureLintIssue, ArchitectureProject} from '../types';
import {checkLayerBoundaries} from './boundaries';
import {checkInvocationTargets} from './calls';
import {createEntityContext} from './context';
import {checkInterfaceContracts} from './contracts';
import {detectCircularDependencies} from './cycles';
import {checkInheritanceHierarchy} from './inheritance';
import {checkTableForeignKeys} from './tables';

export function lintArchitecture(
  project: ArchitectureProject
): ArchitectureLintIssue[] {
  const ctx = createEntityContext(project);

  return [
    ...checkInvocationTargets(project, ctx),
    ...checkTableForeignKeys(project.tables, ctx.knownTableNames),
    ...detectCircularDependencies(project.classes, ctx.knownClassNames),
    ...checkLayerBoundaries(
      project.uiComponents,
      ctx.knownTableNames,
      ctx.knownClassNames
    ),
    ...checkInheritanceHierarchy(project.classes, ctx.knownClassNames),
    ...checkInterfaceContracts(project.classes),
  ];
}

export * from './boundaries';
export * from './calls';
export * from './context';
export * from './contracts';
export * from './cycles';
export * from './inheritance';
export * from './tables';
export type {ArchitectureLintIssue};
