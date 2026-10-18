import type {SyntaxNode} from '@lezer/common';

import type {
  ApiEndpoint,
  ConnectionEdge,
  HttpMethod,
  ParseContext,
} from '../types';
import {getChildren, getText} from './utils';

export function handleApiRouteDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  walk: (child: SyntaxNode | null, parentId?: string) => void
): void {
  const pathNode = node.getChild('RoutePath') || node.getChild('Identifier');
  const path = getText(pathNode, ctx.text);
  const id = `api-${path.replace(/[^a-zA-Z0-9]/g, '_')}`;
  ctx.result.apiRoutes.push({id, path, endpoints: []});

  let child = node.firstChild;
  while (child) {
    walk(child, id);
    child = child.nextSibling;
  }
}

export function handleApiEndpointDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  parentNode?: string
): void {
  const methodNode = node.getChild('HttpMethod');
  const method = methodNode
    ? (getText(methodNode, ctx.text).toUpperCase() as HttpMethod)
    : 'GET';
  const pathNode = node.getChild('RoutePath');
  const name = pathNode ? getText(pathNode, ctx.text) : '';

  let requestType: string | undefined;
  let responseType: string | undefined;

  const paramList = node.getChild('ParamList');
  if (paramList) {
    const param = paramList.getChild('Param');
    if (param) {
      const pType = param.getChild('Type');
      requestType = pType
        ? getText(pType, ctx.text)
        : getText(param.getChild('Identifier'), ctx.text);
    }
  }

  const types = getChildren(node, 'Type');
  if (types.length === 2) {
    requestType = getText(types[0], ctx.text);
    responseType = getText(types[1], ctx.text);
  } else if (types.length === 1) {
    const typeStr = getText(types[0], ctx.text);
    const prev = types[0].prevSibling;
    if (prev && getText(prev, ctx.text) === '(') {
      requestType = typeStr;
    } else {
      responseType = typeStr;
    }
  }

  const r = ctx.result.apiRoutes.find(rt => rt.id === parentNode);
  if (r) {
    const ep: ApiEndpoint = {method, name, requestType, responseType};
    r.endpoints.push(ep);
  }

  const callNode = node.getChild('InvocationTarget');
  if (callNode && parentNode) {
    const verbNode = node.getChild('ActionVerb');
    const verb = verbNode ? getText(verbNode, ctx.text).toLowerCase() : 'call';
    const callStr = getText(callNode, ctx.text);
    const parts = callStr.split('.');
    const targetClass = parts[0].trim();
    const targetMethod =
      parts.length > 1 ? parts.slice(1).join('.').trim() : '';
    const epId = `${parentNode}-${method}-${name.replace(/[^a-zA-Z0-9]/g, '_')}`;
    ctx.result.connections.push({
      id: `edge-${epId}->${targetClass}${targetMethod ? '.' + targetMethod : ''}`,
      sourceId: parentNode,
      sourceMember: name,
      targetId: `unresolved-${targetClass}`,
      targetMember: targetMethod || undefined,
      type: verb === 'call' ? 'invokes' : (verb as ConnectionEdge['type']),
    });

    const route = ctx.result.apiRoutes.find(rt => rt.id === parentNode);
    if (route && route.endpoints.length > 0) {
      route.endpoints[route.endpoints.length - 1].targetHandler = {
        targetClass,
        targetMethod,
      };
    }
  }
}
