import type {SyntaxNode} from '@lezer/common';

import type {ParseContext, UIComponentSpec} from '../types';
import {getText} from './utils';

export function handleUiDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  walk: (child: SyntaxNode | null, parentId?: string) => void
): void {
  const name = getText(node.getChild('Identifier'), ctx.text);
  const id = `ui-${name}`;
  const parentUIId =
    ctx.currentUI.length > 0
      ? ctx.currentUI[ctx.currentUI.length - 1]
      : undefined;

  const uiSpec: UIComponentSpec = {
    id,
    name,
    parentId: parentUIId,
    children: [],
    boundLogicEntities: [],
  };
  ctx.result.uiComponents.push(uiSpec);

  if (parentUIId) {
    const p = ctx.result.uiComponents.find(u => u.id === parentUIId);
    if (p) p.children.push(id);
  }

  ctx.currentUI.push(id);
  let child = node.firstChild;
  while (child) {
    walk(child, id);
    child = child.nextSibling;
  }
  ctx.currentUI.pop();
}

export function handlePropDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  parentNode?: string
): void {
  const name = getText(node.getChild('Identifier'), ctx.text);
  const isOpt = !!node.getChild('?');
  const typeNode = node.getChild('Type');
  const u = ctx.result.uiComponents.find(ui => ui.id === parentNode);
  if (u) {
    u.props = u.props || [];
    u.props.push({
      name,
      isOptional: isOpt || undefined,
      type: typeNode ? getText(typeNode, ctx.text) : 'any',
    });
  }
}

export function handleBindsDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  parentNode?: string
): void {
  const boundName = getText(node.getChild('Identifier'), ctx.text);
  const u = ctx.result.uiComponents.find(ui => ui.id === parentNode);
  if (u) {
    u.boundLogicEntities = u.boundLogicEntities || [];
    u.boundLogicEntities.push(boundName);
    ctx.result.connections.push({
      id: `edge-${u.id}-binds-entity-${boundName}`,
      sourceId: u.id,
      targetId: `unresolved-${boundName}`,
      type: 'binds',
    });
  }
  const c = ctx.result.classes.find(cl => cl.id === parentNode);
  if (c) {
    ctx.result.connections.push({
      id: `edge-${c.id}-binds-entity-${boundName}`,
      sourceId: c.id,
      targetId: `unresolved-${boundName}`,
      type: 'invokes',
    });
  }
}

export function handleUiAction(
  ctx: ParseContext,
  node: SyntaxNode,
  parentNode: string
): boolean {
  const u = ctx.result.uiComponents.find(ui => ui.id === parentNode);
  if (!u) return false;

  const verbNode = node.getChild('ActionVerb');
  const rawVerb = verbNode ? getText(verbNode, ctx.text).toLowerCase() : 'call';
  const targetNode = node.getChild('InvocationTarget');
  const targetStr = targetNode ? getText(targetNode, ctx.text) : '';
  const typeNode = node.getChild('Type');
  const payloadType = typeNode ? getText(typeNode, ctx.text) : 'any';

  if (rawVerb.startsWith('emit')) {
    u.emits = u.emits || [];
    u.emits.push({name: targetStr, payloadType});
    return true;
  }
  if (rawVerb.startsWith('render')) {
    const renderedName = targetStr.includes('.')
      ? targetStr.split('.')[1]
      : targetStr;
    u.renderedComponents = u.renderedComponents || [];
    u.renderedComponents.push(renderedName);
    ctx.result.connections.push({
      id: `edge-${u.id}-renders-ui-${renderedName}`,
      sourceId: u.id,
      targetId: `ui-${renderedName}`,
      type: 'render',
    });
    return true;
  }
  return false;
}
