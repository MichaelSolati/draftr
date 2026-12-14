import type {SyntaxNode} from '@lezer/common';

import type {EventSpec, FunctionSpec, ParseContext} from '../types';
import {parseAction, parseHandler} from './actions';
import {getChildren, getText, parseParamList, parseVisibility} from './utils';

export function handleEventDeclaration(
  ctx: ParseContext,
  node: SyntaxNode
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

  for (const action of getChildren(node, 'ActionDeclaration')) {
    const handler = parseHandler(ctx, action, id, undefined, 'emits');
    if (handler) eventSpec.targets.push(handler);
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
