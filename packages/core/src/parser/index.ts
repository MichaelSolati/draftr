import type {SyntaxNode, SyntaxNodeRef} from '@lezer/common';

import {parser} from '../grammar/index';
import type {ParseContext, ParseResult} from '../types';
import {parseAction} from './actions';
import {handleApiEndpointDeclaration, handleApiRouteDeclaration} from './api';
import {
  handleClassDeclaration,
  handleMethodDeclaration,
  handlePropertyDeclaration,
} from './classes';
import {
  handleEventDeclaration,
  handleFunctionDeclaration,
  handleStateActionDeclaration,
  handleStateDeclaration,
} from './events';
import {handleColumnDeclaration, handleTableDeclaration} from './tables';
import {
  handleBindsDeclaration,
  handlePropDeclaration,
  handleUiAction,
  handleUiDeclaration,
} from './ui';
import {createLineLookup, resolveTargetEntityId} from './utils';

export type {ParseContext, ParseResult} from '../types';
export {resolveTargetEntityId} from './utils';

export function parseOutline(text: string): ParseResult {
  const getLine = createLineLookup(text);

  const ctx: ParseContext = {
    text,
    result: {
      classes: [],
      uiComponents: [],
      tables: [],
      apiRoutes: [],
      events: [],
      states: [],
      functions: [],
      connections: [],
      diagnostics: [],
    },
    getLine,
    currentUI: [],
  };

  const tree = parser.parse(text);

  tree.cursor().iterate((node: SyntaxNodeRef) => {
    if (node.name === '⚠') {
      ctx.result.diagnostics.push({
        line: getLine(node.from),
        message: 'Syntax error',
        severity: 'error',
      });
    }
  });

  function walk(node: SyntaxNode | null, parentNode?: string) {
    if (!node) return;

    switch (node.name) {
      case 'ClassDeclaration':
        handleClassDeclaration(ctx, node, walk);
        break;
      case 'MethodDeclaration':
        handleMethodDeclaration(ctx, node, parentNode);
        break;
      case 'PropertyDeclaration':
        handlePropertyDeclaration(ctx, node, parentNode);
        break;
      case 'UiDeclaration':
        handleUiDeclaration(ctx, node, walk);
        break;
      case 'PropDeclaration':
        handlePropDeclaration(ctx, node, parentNode);
        break;
      case 'BindsDeclaration':
        handleBindsDeclaration(ctx, node, parentNode);
        break;
      case 'TableDeclaration':
        handleTableDeclaration(ctx, node, walk);
        break;
      case 'ColumnDeclaration':
        handleColumnDeclaration(ctx, node, parentNode);
        break;
      case 'ApiRouteDeclaration':
        handleApiRouteDeclaration(ctx, node, walk);
        break;
      case 'ApiEndpointDeclaration':
        handleApiEndpointDeclaration(ctx, node, parentNode);
        break;
      case 'EventDeclaration':
        handleEventDeclaration(ctx, node, walk);
        break;
      case 'FunctionDeclaration':
        handleFunctionDeclaration(ctx, node);
        break;
      case 'StateDeclaration':
        handleStateDeclaration(ctx, node, walk);
        break;
      case 'StateActionDeclaration':
        handleStateActionDeclaration(ctx, node, parentNode);
        break;
      case 'ActionDeclaration': {
        if (parentNode && handleUiAction(ctx, node, parentNode)) {
          break;
        }
        const c = ctx.result.classes.find(cl => cl.id === parentNode);
        const lastMethod =
          c && c.methods.length > 0
            ? c.methods[c.methods.length - 1]
            : undefined;
        const call = parseAction(
          ctx,
          node,
          parentNode || '',
          lastMethod ? lastMethod.name : ''
        );
        if (call && lastMethod) {
          lastMethod.calls = lastMethod.calls || [];
          lastMethod.calls.push(call);
        }
        break;
      }
      default: {
        let child = node.firstChild;
        while (child) {
          walk(child, parentNode);
          child = child.nextSibling;
        }
        break;
      }
    }
  }

  walk(tree.topNode);

  // Resolution pass
  for (const conn of ctx.result.connections) {
    if (conn.targetId.startsWith('unresolved-')) {
      const targetName = conn.targetId.slice('unresolved-'.length);
      conn.targetId = resolveTargetEntityId(
        targetName,
        ctx.result.classes,
        ctx.result.tables,
        ctx.result.apiRoutes,
        ctx.result.events,
        ctx.result.states,
        ctx.result.functions
      );
    }
  }

  // Filter out generic syntax errors on lines that already have specific diagnostics
  ctx.result.diagnostics = ctx.result.diagnostics.filter(d => {
    if (d.message === 'Syntax error') {
      return !ctx.result.diagnostics.some(
        other => other.line === d.line && other.message !== 'Syntax error'
      );
    }
    return true;
  });

  return ctx.result;
}
