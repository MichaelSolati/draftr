import type {SyntaxNode} from '@lezer/common';

import type {EventSpec, FunctionSpec, ParseContext} from '../types';
import {parseAction} from './actions';
import {getChildren, getText, parseParamList, parseVisibility} from './utils';

export function handleEventDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  walk: (child: SyntaxNode | null, parentId?: string) => void
): void {
  const name = getText(node.getChild('Identifier'), ctx.text);
  const id = `event-${name}`;
  const typeNode = node.getChild('Type');
  let payloadType = typeNode ? getText(typeNode, ctx.text) : undefined;
  if (!payloadType) {
    const paramList = node.getChild('ParamList');
    if (paramList) {
      const param = paramList.getChild('Param');
      if (param) {
        const pType = param.getChild('Type');
        payloadType = pType
          ? getText(pType, ctx.text)
          : getText(param.getChild('Identifier'), ctx.text);
      }
    }
  }

  const eventSpec: EventSpec = {id, name, payloadType, targets: []};
  ctx.result.events.push(eventSpec);

  const targetNode = node.getChild('InvocationTarget');
  if (targetNode) {
    const targetStr = getText(targetNode, ctx.text);
    const parts = targetStr.split('.');
    const targetClass = parts[0].trim();
    const targetMethod =
      parts.length > 1 ? parts.slice(1).join('.').trim() : 'handle';
    eventSpec.targets.push({targetClass, targetMethod});
    ctx.result.connections.push({
      id: `edge-${id}-emits->${targetClass}.${targetMethod}`,
      sourceId: id,
      targetId: `unresolved-${targetClass}`,
      targetMember: targetMethod,
      type: 'emits',
    });
  }

  let child = node.firstChild;
  while (child) {
    walk(child, id);
    child = child.nextSibling;
  }
}

export function handleFunctionDeclaration(
  ctx: ParseContext,
  node: SyntaxNode
): void {
  const visNode = node.getChild('Visibility');
  const visibility = parseVisibility(getText(visNode, ctx.text));
  const name = getText(node.getChild('Identifier'), ctx.text);
  const id = `func-${name}`;
  const typeNode = node.getChild('Type');
  const params = parseParamList(node.getChild('ParamList'), ctx.text);

  const funcSpec: FunctionSpec = {
    id,
    name,
    visibility,
    parameters: params,
    returnType: typeNode ? getText(typeNode, ctx.text) : 'void',
    calls: [],
  };
  if (!ctx.result.functions) ctx.result.functions = [];
  ctx.result.functions.push(funcSpec);

  getChildren(node, 'ActionDeclaration').forEach(a => {
    const call = parseAction(ctx, a, id, name);
    if (call) {
      funcSpec.calls = funcSpec.calls || [];
      funcSpec.calls.push(call);
    }
  });
}

export function handleStateDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  walk: (child: SyntaxNode | null, parentId?: string) => void
): void {
  const name = getText(node.getChild('Identifier'), ctx.text);
  const id = `state-${name}`;
  ctx.result.states.push({id, name, fields: []});

  let child = node.firstChild;
  while (child) {
    walk(child, id);
    child = child.nextSibling;
  }
}

export function handleStateActionDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  parentNode?: string
): void {
  const name = getText(node.getChild('Identifier'), ctx.text);
  const typeNode = node.getChild('Type');
  const st = ctx.result.states.find(s => s.id === parentNode);
  if (st) {
    st.fields.push({
      name,
      type: typeNode ? getText(typeNode, ctx.text) : 'void',
      modifier: 'action',
    });
  }
}
