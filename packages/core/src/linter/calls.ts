import type {
  ArchitectureLintIssue,
  ArchitectureProject,
  HandlerTarget,
} from '../types';
import type {EntityLookupContext} from './context';

export function checkInvocationTargets(
  project: ArchitectureProject,
  ctx: EntityLookupContext
): ArchitectureLintIssue[] {
  const issues = new Map<string, ArchitectureLintIssue>();
  const report = (
    sourceName: string,
    label: string,
    description: string,
    sourceEntityId?: string
  ) => {
    const id = `missing-target-${sourceName}-${label}`;
    if (issues.has(id)) return;
    issues.set(id, {
      id,
      severity: 'error',
      title: 'Unresolved Call Target',
      description,
      affectedEntityId: sourceEntityId,
    });
  };

  const classByName = new Map(project.classes.map(c => [c.name, c]));
  const routeByName = new Map(
    (project.apiRoutes || []).flatMap(r => [
      [r.path, r],
      [r.id, r],
    ])
  );

  /** Checks a `call` target: a class method, a function, or an API endpoint. */
  const checkCallTarget = (
    call: HandlerTarget,
    sourceName: string,
    sourceEntityId?: string
  ) => {
    const {targetClass, targetMethod, targetKind} = call;
    const fail = (label: string, description: string) =>
      report(
        sourceName,
        label,
        `"${sourceName}" ${description}`,
        sourceEntityId
      );
    if (targetKind === 'function') {
      if (!ctx.knownFunctionNames.has(targetClass)) {
        fail(`::${targetClass}`, `calls no function named "${targetClass}"`);
      }
    } else if (targetKind === 'endpoint') {
      const route = routeByName.get(targetClass);
      if (!route) {
        fail(targetClass, `calls no API named "${targetClass}"`);
      } else if (
        !route.endpoints.some(e => `${e.method} ${e.name}` === targetMethod)
      ) {
        fail(
          `${targetClass}.${targetMethod}`,
          `calls no endpoint "${targetMethod}" on "${targetClass}"`
        );
      }
    } else {
      const cls = classByName.get(targetClass);
      if (!cls) {
        const hint = routeByName.has(targetClass)
          ? `; call an API endpoint with "${targetClass} VERB /path"`
          : '';
        fail(targetClass, `calls no class named "${targetClass}"${hint}`);
      } else if (!cls.methods.some(m => m.name === targetMethod)) {
        fail(
          `${targetClass}.${targetMethod}`,
          `calls "${targetClass}.${targetMethod}", but "${targetClass}" has no method "${targetMethod}"`
        );
      }
    }
  };

  const checkCalls = (
    calls: Array<HandlerTarget & {verb?: string}> | undefined,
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
        checkCallTarget(call, sourceName, sourceEntityId);
        continue;
      } else {
        isValid = ctx.allEntityNames.has(call.targetClass);
      }

      if (!isValid) {
        report(
          sourceName,
          call.targetClass,
          `"${sourceName}" references non-existent target "${call.targetClass}"`,
          sourceEntityId
        );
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

  // Calls from UI components, events, and API endpoints exist only as edges.
  const edgeSource = /^(ui|event|api)-/;
  for (const edge of project.connections) {
    if (!edgeSource.test(edge.sourceId)) continue;
    if (edge.type !== 'invokes' && edge.type !== 'emits') continue;
    const targetName = edge.targetId.replace(/^[a-z]+-/, '');
    const kind = edge.targetId.startsWith('func-')
      ? 'function'
      : edge.targetId.startsWith('api-') &&
          /^[A-Z]+ \//.test(edge.targetMember ?? '')
        ? 'endpoint'
        : undefined;
    const source = edge.sourceId.replace(/^[a-z]+-/, '');
    if (!kind && !edge.targetMember) continue;
    checkCallTarget(
      {
        targetClass: targetName,
        targetMethod: edge.targetMember ?? '',
        targetKind: kind,
      },
      source,
      edge.sourceId
    );
  }

  return [...issues.values()];
}
