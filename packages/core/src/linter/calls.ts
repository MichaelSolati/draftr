import type {ArchitectureLintIssue, ArchitectureProject} from '../types';
import type {EntityLookupContext} from './context';

export function checkInvocationTargets(
  project: ArchitectureProject,
  ctx: EntityLookupContext
): ArchitectureLintIssue[] {
  const issues: ArchitectureLintIssue[] = [];

  const checkCalls = (
    calls: Array<{targetClass: string; verb?: string}> | undefined,
    sourceName: string,
    sourceEntityId?: string
  ) => {
    if (!calls) return;
    for (const call of calls) {
      if (!call.targetClass) continue;
      const verb = call.verb;
      let isValid = false;

      if (verb === 'query' || verb === 'mutate') {
        isValid = ctx.knownTableNames.has(call.targetClass);
      } else if (verb === 'dispatch') {
        isValid = ctx.knownStateNames.has(call.targetClass);
      } else if (verb === 'emit') {
        isValid =
          ctx.knownEventNames.has(call.targetClass) ||
          ctx.knownUIComponentNames.has(call.targetClass);
      } else if (verb === 'render') {
        isValid =
          ctx.knownUIComponentNames.has(call.targetClass) ||
          ctx.knownUIComponentNames.has(call.targetClass.replace(/^ui\./, ''));
      } else if (verb === 'call') {
        isValid =
          ctx.knownClassNames.has(call.targetClass) ||
          ctx.knownFunctionNames.has(call.targetClass) ||
          ctx.knownApiNames.has(call.targetClass);
      } else {
        isValid = ctx.allEntityNames.has(call.targetClass);
      }

      if (!isValid) {
        issues.push({
          id: `missing-target-${sourceName}-${call.targetClass}`,
          severity: 'error',
          title: 'Unresolved Call Target',
          description: `"${sourceName}" references non-existent target "${call.targetClass}"`,
          affectedEntityId: sourceEntityId,
        });
      }
    }
  };

  for (const cls of project.classes) {
    for (const meth of cls.methods) {
      checkCalls(meth.calls, `${cls.name}.${meth.name}()`, cls.id);
    }
  }

  if (project.functions) {
    for (const fn of project.functions) {
      checkCalls(fn.calls, `function ${fn.name}()`, fn.id);
    }
  }

  return issues;
}
