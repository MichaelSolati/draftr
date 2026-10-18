import type {SyntaxNode} from '@lezer/common';

import type {MethodSignature, ParseContext, PropertyDefinition} from '../types';
import {parseAction} from './actions';
import {
  getChildren,
  getText,
  parseModifiers,
  parseParamList,
  parseVisibility,
} from './utils';

export function handleClassDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  walk: (child: SyntaxNode | null, parentId?: string) => void
): void {
  const classKw = node.getChild('ClassKeyword');
  const kindStr = getText(classKw, ctx.text).replace(/\s+/g, ' ');
  const kind =
    kindStr === 'abstract class'
      ? 'abstract'
      : (kindStr as 'class' | 'type' | 'interface');

  const identifiers = getChildren(node, 'Identifier');
  const name = getText(identifiers[0], ctx.text);
  const id = `entity-${name}`;

  let superClass: string | undefined;
  const interfaces: string[] = [];
  let i = 1;
  const firstLine = ctx.text.slice(
    node.from,
    ctx.text.indexOf('\n', node.from) !== -1
      ? ctx.text.indexOf('\n', node.from)
      : node.to
  );
  if (firstLine.includes(' extends ')) {
    superClass = getText(identifiers[i++], ctx.text);
    ctx.result.connections.push({
      id: `edge-${id}-inherits-entity-${superClass}`,
      sourceId: id,
      targetId: `unresolved-${superClass}`,
      type: 'inherits',
    });
  }
  if (firstLine.includes(' implements ')) {
    while (i < identifiers.length) {
      const iface = getText(identifiers[i++], ctx.text);
      interfaces.push(iface);
      ctx.result.connections.push({
        id: `edge-${id}-implements-entity-${iface}`,
        sourceId: id,
        targetId: `unresolved-${iface}`,
        type: 'implements',
      });
    }
  }

  ctx.result.classes.push({
    id,
    name,
    kind,
    superClass,
    interfaces: interfaces.length ? interfaces : undefined,
    properties: [],
    methods: [],
  });

  let child = node.firstChild;
  while (child) {
    walk(child, id);
    child = child.nextSibling;
  }
}

export function handleMethodDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  parentNode?: string
): void {
  const visNode = node.getChild('Visibility');
  const visibility = parseVisibility(getText(visNode, ctx.text));
  const mods = parseModifiers(node, ctx.text);
  const name = getText(node.getChild('Identifier'), ctx.text);
  const typeNode = node.getChild('Type');
  const params = parseParamList(node.getChild('ParamList'), ctx.text);

  const methodSig: MethodSignature = {
    name,
    visibility,
    parameters: params,
    returnType: typeNode ? getText(typeNode, ctx.text) : 'void',
    isStatic: mods.isStatic,
    isAsync: mods.isAsync,
    accessor: mods.accessor,
    calls: [],
  };

  const c = ctx.result.classes.find(cl => cl.id === parentNode);
  if (c) c.methods.push(methodSig);

  const inlineTarget = node.getChild('InvocationTarget');
  if (inlineTarget && parentNode) {
    const inlineCall = parseAction(ctx, node, parentNode, name);
    if (inlineCall && c) {
      methodSig.calls = methodSig.calls || [];
      methodSig.calls.push(inlineCall);
    }
  }

  if (parentNode) {
    getChildren(node, 'ActionDeclaration').forEach(a => {
      const call = parseAction(ctx, a, parentNode, name);
      if (call && c) {
        methodSig.calls = methodSig.calls || [];
        methodSig.calls.push(call);
      }
    });
  }
}

export function handlePropertyDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  parentNode?: string
): void {
  const visNode = node.getChild('Visibility');
  const visibility = parseVisibility(getText(visNode, ctx.text));
  const mods = parseModifiers(node, ctx.text);
  const name = getText(node.getChild('Identifier'), ctx.text);
  const isOptional = !!node.getChild('?');
  const typeNode = node.getChild('Type');

  const prop: PropertyDefinition = {
    name,
    visibility,
    type: typeNode ? getText(typeNode, ctx.text) : 'any',
    isOptional: isOptional || undefined,
    isStatic: mods.isStatic,
    accessor: mods.accessor,
  };

  const c = ctx.result.classes.find(cl => cl.id === parentNode);
  if (c) c.properties.push(prop);

  const st = ctx.result.states.find(s => s.id === parentNode);
  if (st) {
    st.fields.push({
      name: prop.name,
      type: prop.type,
      modifier: mods.accessor,
    });
  }
}
