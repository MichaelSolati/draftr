import type {SyntaxNode, SyntaxNodeRef} from '@lezer/common';

import {parser} from '../grammar/index';
import type {ParseContext, ParserDiagnostic, ParseResult} from '../types';
import {parseAction} from './actions';
import {
  checkColonPathParams,
  handleApiEndpointDeclaration,
  handleApiRouteDeclaration,
} from './api';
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

  // One bad token derails every line after it, so report only the first
  // error in each top-level entity and on each line.
  const generic = new Set<ParserDiagnostic>();
  const reported = new Set<string>();
  const entities: {from: number; to: number}[] = [];
  for (let n = tree.topNode.firstChild; n; n = n.nextSibling) {
    if (n.name !== '⚠') entities.push({from: n.from, to: n.to});
  }
  tree.cursor().iterate((node: SyntaxNodeRef) => {
    if (node.name !== '⚠') return;
    const entity = entities.find(e => node.from >= e.from && node.from < e.to);
    const line = getLine(node.from);
    const keys = [entity ? `entity-${entity.from}` : '', `line-${line}`];
    if (keys.some(k => k && reported.has(k))) return;
    keys.forEach(k => reported.add(k));
    const token = text.slice(node.from, node.to).trim();
    const diagnostic: ParserDiagnostic = {
      line,
      message: token ? `Unexpected "${token}"` : 'Syntax error',
      severity: 'error',
    };
    generic.add(diagnostic);
    ctx.result.diagnostics.push(diagnostic);
  });

  checkColonPathParams(ctx);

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
        handleEventDeclaration(ctx, node);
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

  // Targets can be declared after the line that references them, so resolve them after the walk.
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
  ctx.result.diagnostics = ctx.result.diagnostics.filter(
    d =>
      !generic.has(d) ||
      !ctx.result.diagnostics.some(
        other => other.line === d.line && !generic.has(other)
      )
  );

  return ctx.result;
}
