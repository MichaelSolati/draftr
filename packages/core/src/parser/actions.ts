import type {SyntaxNode} from '@lezer/common';

import type {ConnectionEdge, MethodCall, ParseContext} from '../types';
import {getText} from './utils';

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

  const targetNode = actionNode.getChild('InvocationTarget');
  if (!targetNode || getText(targetNode, ctx.text) === '') {
    ctx.result.diagnostics.push({
      line: ctx.getLine(actionNode.from),
      message: `Incomplete invocation statement: expected target entity or method after "${rawVerb}"`,
      severity: 'info',
    });
    return undefined;
  }

  const targetStr = getText(targetNode, ctx.text);
  let targetClass = '';
  let targetMethod = '';
  if (targetStr.includes('.')) {
    const parts = targetStr.split('.');
    targetClass = parts[0].trim();
    targetMethod = parts.slice(1).join('.').trim();
  } else {
    const singleId = targetStr.trim();
    const currentEntity = ctx.result.classes.find(c => c.id === parentId);
    if (
      currentEntity &&
      (currentEntity.methods.some(m => m.name === singleId) ||
        /^[a-z]/.test(singleId))
    ) {
      targetClass = currentEntity.name;
      targetMethod = singleId;
    } else {
      targetClass = singleId;
      targetMethod = '';
    }
  }

  if (
    targetClass.toLowerCase() === 'this' ||
    targetClass.toLowerCase() === 'self'
  ) {
    const currentEntity = ctx.result.classes.find(c => c.id === parentId);
    if (currentEntity) targetClass = currentEntity.name;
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

  ctx.result.connections.push({
    id: `edge-${parentId}-${parentMember}->${targetClass}${targetMethod ? '.' + targetMethod : ''}`,
    sourceId: parentId,
    sourceMember: parentMember || undefined,
    targetId: `unresolved-${targetClass}`,
    targetMember: targetMethod || undefined,
    type: verb === 'call' ? 'invokes' : (verb as ConnectionEdge['type']),
  });

  const callObj: MethodCall = {targetClass, targetMethod, verb};
  if (payload) callObj.payload = payload;
  return callObj;
}

/** Parses a `call Target.method` line under an event or endpoint. */
export function parseHandler(
  ctx: ParseContext,
  node: SyntaxNode,
  sourceId: string,
  sourceMember: string | undefined,
  type: ConnectionEdge['type']
): {targetClass: string; targetMethod: string} | undefined {
  const line = ctx.getLine(node.from);
  const verb = getText(node.getChild('ActionVerb'), ctx.text);
  const [targetClass, ...rest] = getText(
    node.getChild('InvocationTarget'),
    ctx.text
  ).split('.');
  const targetMethod = rest.join('.');
  const problem =
    verb !== 'call'
      ? `Handlers use call, not "${verb}"`
      : !targetMethod
        ? `Handler must name a method, for example "call ${targetClass}.method"`
        : '';
  if (problem) {
    ctx.result.diagnostics.push({line, message: problem, severity: 'error'});
    return undefined;
  }
  ctx.result.connections.push({
    id: `edge-${sourceId}-${sourceMember ?? ''}->${targetClass}.${targetMethod}`,
    sourceId,
    sourceMember,
    targetId: `unresolved-${targetClass}`,
    targetMember: targetMethod,
    type,
  });
  return {targetClass, targetMethod};
}
