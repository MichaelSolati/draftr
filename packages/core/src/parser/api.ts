import type {SyntaxNode} from '@lezer/common';

import type {ApiEndpoint, HttpMethod, ParseContext} from '../types';
import {parseHandler} from './actions';
import {getChildren, getText} from './utils';

const COLON_PATH_PARAM =
  /^\s*(?:api|GET|POST|PUT|PATCH|DELETE)\s+\S*\/:[A-Za-z_]/;

/** Flags `/:id` route params, which don't parse because `:` separates types. */
export function checkColonPathParams(ctx: ParseContext): void {
  let offset = 0;
  for (const line of ctx.text.split('\n')) {
    if (COLON_PATH_PARAM.test(line)) {
      ctx.result.diagnostics.push({
        line: ctx.getLine(offset),
        message: 'Use {name} for path parameters, not :name',
        severity: 'error',
      });
    }
    offset += line.length + 1;
  }
}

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
  if (r?.endpoints.some(e => e.method === method && e.name === name)) {
    ctx.result.diagnostics.push({
      line: ctx.getLine(node.from),
      message: `Duplicate endpoint "${method} ${name}" in "${r.path}"`,
      severity: 'error',
    });
  }
  if (r) {
    const ep: ApiEndpoint = {method, name, requestType, responseType};
    r.endpoints.push(ep);
  }

  const route = ctx.result.apiRoutes.find(rt => rt.id === parentNode);
  const endpoint = route?.endpoints[route.endpoints.length - 1];
  for (const action of getChildren(node, 'ActionDeclaration')) {
    const handler = parseHandler(
      ctx,
      action,
      parentNode ?? '',
      name,
      'invokes'
    );
    if (handler && endpoint && !endpoint.targetHandler) {
      endpoint.targetHandler = handler;
    }
  }
}
