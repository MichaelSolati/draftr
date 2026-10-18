import type {SyntaxNode} from '@lezer/common';

import type {
  ApiRouteSpec,
  ClassSpec,
  EventSpec,
  FunctionSpec,
  MethodParameter,
  StateSpec,
  TableSpec,
  Visibility,
} from '../types';

export function getText(node: SyntaxNode | null, text: string): string {
  if (!node) return '';
  return text.slice(node.from, node.to).trim();
}

export function getChildren(node: SyntaxNode, name: string): SyntaxNode[] {
  const children: SyntaxNode[] = [];
  let child = node.firstChild;
  while (child) {
    if (child.name === name) children.push(child);
    child = child.nextSibling;
  }
  return children;
}

export function createLineLookup(text: string): (pos: number) => number {
  const lineOffsets = [0];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n') lineOffsets.push(i + 1);
  }
  return (pos: number) => {
    let line = 1;
    for (let i = 0; i < lineOffsets.length; i++) {
      if (pos >= lineOffsets[i]) {
        line = i + 1;
      } else {
        break;
      }
    }
    return line;
  };
}

export function parseVisibility(token?: string): Visibility {
  if (!token) return 'public';
  switch (token.toLowerCase()) {
    case '-':
    case 'private':
      return 'private';
    case '#':
    case 'protected':
      return 'protected';
    case '+':
    case 'public':
    case 'readonly':
    default:
      return 'public';
  }
}

export function parseModifiers(
  node: SyntaxNode,
  text: string
): {isStatic?: boolean; isAsync?: boolean; accessor?: 'get' | 'set'} {
  const mods = getChildren(node, 'Modifier').map(m => getText(m, text));
  return {
    isStatic: mods.includes('static') ? true : undefined,
    isAsync: mods.includes('async') ? true : undefined,
    accessor: mods.includes('get')
      ? 'get'
      : mods.includes('set')
        ? 'set'
        : undefined,
  };
}

export function parseParamList(
  paramList: SyntaxNode | null,
  text: string
): MethodParameter[] {
  if (!paramList) return [];
  return getChildren(paramList, 'Param').map(param => {
    const name = getText(param.getChild('Identifier'), text);
    const isOptional = !!getText(param.getChild('?'), text);
    const typeNode = param.getChild('Type');
    return {
      name,
      type: typeNode ? getText(typeNode, text) : 'any',
      isOptional: isOptional || undefined,
    };
  });
}

export function resolveTargetEntityId(
  targetName: string,
  classes: ClassSpec[],
  tables: TableSpec[],
  apiRoutes: ApiRouteSpec[],
  events: EventSpec[],
  states: StateSpec[],
  functions?: FunctionSpec[]
): string {
  const matchingClass = classes.find(c => c.name === targetName);
  if (matchingClass) return matchingClass.id;
  const matchingTable = tables.find(t => t.name === targetName);
  if (matchingTable) return matchingTable.id;
  const matchingApi = apiRoutes.find(
    r => r.path === targetName || r.id === targetName
  );
  if (matchingApi) return matchingApi.id;
  const matchingEvent = events.find(e => e.name === targetName);
  if (matchingEvent) return matchingEvent.id;
  const matchingState = states.find(s => s.name === targetName);
  if (matchingState) return matchingState.id;
  const matchingFunc = functions?.find(f => f.name === targetName);
  if (matchingFunc) return matchingFunc.id;
  return `entity-${targetName}`;
}
