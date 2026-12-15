import type {SyntaxNode} from '@lezer/common';

import type {
  CallTargetKind,
  ConnectionEdge,
  HandlerTarget,
  MethodCall,
  ParseContext,
} from '../types';
import {getChildren, getText} from './utils';

interface ParsedTarget {
  kind?: CallTargetKind;
  targetClass: string;
  /** Method name, `VERB /path` for an endpoint, or empty. */
  targetMethod: string;
  /** Whether the target was a bare name with no `.`, `::`, or endpoint. */
  bare: boolean;
}

function readTarget(ctx: ParseContext, node: SyntaxNode): ParsedTarget | null {
  const invocation = node.getChild('InvocationTarget');
  if (invocation) {
    const [targetClass, ...rest] = getText(invocation, ctx.text).split('.');
    return {
      targetClass: targetClass.trim(),
      targetMethod: rest.join('.').trim(),
      bare: rest.length === 0,
    };
  }
  const fn = node.getChild('FunctionTarget');
  if (fn) {
    return {
      kind: 'function',
      targetClass: getText(fn.getChild('Identifier'), ctx.text),
      targetMethod: '',
      bare: false,
    };
  }
  const endpoint = node.getChild('EndpointTarget');
  if (endpoint) {
    const verb = getText(endpoint.getChild('HttpMethod'), ctx.text);
    const paths = getChildren(endpoint, 'RoutePath');
    const path = getText(paths[paths.length - 1], ctx.text);
    return {
      kind: 'endpoint',
      targetClass: getText(endpoint.firstChild, ctx.text),
      targetMethod: `${verb} ${path}`,
      bare: false,
    };
  }
  return null;
}

function targetLabel(target: ParsedTarget): string {
  if (target.kind === 'function') return `::${target.targetClass}`;
  return target.targetMethod
    ? `${target.targetClass}.${target.targetMethod}`
    : target.targetClass;
}

function targetEdge(
  sourceId: string,
  sourceMember: string,
  target: ParsedTarget,
  type: ConnectionEdge['type']
): ConnectionEdge {
  const label = targetLabel(target);
  return {
    id: `edge-${sourceId}-${sourceMember}->${label}`,
    sourceId,
    sourceMember: sourceMember || undefined,
    targetId:
      target.kind === 'function'
        ? `func-${target.targetClass}`
        : `unresolved-${target.targetClass}`,
    targetMember: target.targetMethod || undefined,
    type,
  };
}

/** Adds an edge unless the same call was already written. */
function addEdge(ctx: ParseContext, edge: ConnectionEdge): boolean {
  if (
    ctx.result.connections.some(c => c.id === edge.id && c.type === edge.type)
  ) {
    return false;
  }
  ctx.result.connections.push(edge);
  return true;
}

export function parseAction(
  ctx: ParseContext,
  actionNode: SyntaxNode,
  parentId: string,
  parentMember: string,
  verbOverride?: MethodCall['verb']
): MethodCall | undefined {
  const verbNode = actionNode.getChild('ActionVerb');
  const rawVerb = verbNode
    ? getText(verbNode, ctx.text).toLowerCase()
    : verbOverride || 'call';
  let verb: MethodCall['verb'] = 'call';
  if (rawVerb.startsWith('emit')) verb = 'emit';
  else if (rawVerb.startsWith('dispatch')) verb = 'dispatch';
  else if (rawVerb.startsWith('query')) verb = 'query';
  else if (rawVerb.startsWith('mutate')) verb = 'mutate';
  else if (rawVerb.startsWith('render')) verb = 'render';

  const line = ctx.getLine(actionNode.from);
  const error = (message: string) => {
    ctx.result.diagnostics.push({line, message, severity: 'error'});
    return undefined;
  };

  const target = readTarget(ctx, actionNode);
  if (!target || !target.targetClass) {
    ctx.result.diagnostics.push({
      line,
      message: `Incomplete invocation statement: expected target entity or method after "${rawVerb}"`,
      severity: 'info',
    });
    return undefined;
  }

  if (target.kind && verb !== 'call') {
    return error(
      target.kind === 'function'
        ? 'Only "call" can target a function with "::".'
        : 'Only "call" can target an API endpoint.'
    );
  }

  if (verb === 'call' && target.bare) {
    const owner = ctx.result.classes.find(c => c.id === parentId);
    if (owner) {
      target.targetMethod = target.targetClass;
      target.targetClass = owner.name;
    } else if (ctx.result.functions?.some(f => f.id === parentId)) {
      return error(`Call a function with "::${target.targetClass}".`);
    } else {
      return error(
        `Name the target as "Class.method": "call ${target.targetClass}".`
      );
    }
  }

  let payload: string | undefined;
  const typeNode = actionNode.getChild('Type');
  if (typeNode) {
    payload = getText(typeNode, ctx.text);
  } else {
    const paramList = actionNode.getChild('ParamList');
    if (paramList) {
      payload = ctx.text.slice(paramList.from + 1, paramList.to - 1).trim();
    }
  }

  const type = verb === 'call' ? 'invokes' : (verb as ConnectionEdge['type']);
  if (!addEdge(ctx, targetEdge(parentId, parentMember, target, type))) {
    return undefined;
  }

  const callObj: MethodCall = {
    targetClass: target.targetClass,
    targetMethod: target.targetMethod,
    verb,
  };
  if (target.kind) callObj.targetKind = target.kind;
  if (payload) callObj.payload = payload;
  return callObj;
}

/** Parses a `call Target.method` or `call ::function` line under an event or endpoint. */
export function parseHandler(
  ctx: ParseContext,
  node: SyntaxNode,
  sourceId: string,
  sourceMember: string | undefined,
  type: ConnectionEdge['type']
): HandlerTarget | undefined {
  const line = ctx.getLine(node.from);
  const verb = getText(node.getChild('ActionVerb'), ctx.text);
  const target = readTarget(ctx, node);
  const problem =
    verb !== 'call'
      ? `Handlers use call, not "${verb}"`
      : !target || target.kind === 'endpoint'
        ? 'Handler must name a method or a function, for example "call Service.method" or "call ::function"'
        : target.kind !== 'function' && !target.targetMethod
          ? `Handler must name a method, for example "call ${target.targetClass}.method"`
          : '';
  if (problem || !target) {
    ctx.result.diagnostics.push({line, message: problem, severity: 'error'});
    return undefined;
  }
  addEdge(ctx, targetEdge(sourceId, sourceMember ?? '', target, type));
  const handler: HandlerTarget = {
    targetClass: target.targetClass,
    targetMethod: target.targetMethod,
  };
  if (target.kind) handler.targetKind = target.kind;
  return handler;
}
