import {parser} from '@draftr/core';

import {type SemanticToken} from './types';

type LezerNode = ReturnType<ReturnType<typeof parser.parse>['resolveInner']>;

export const SEMANTIC_TOKEN_TYPES = [
  'class', // 0: object_type
  'keyword', // 1: verb
  'modifier', // 2: modifier
  'namespace', // 3: target
  'type', // 4: type
  'variable', // 5: name
  'function', // 6: name_fn
  'string', // 7: string
  'number', // 8: number
];

const TOKEN_TYPE_MAP: Record<string, number> = {
  class: 0,
  interface: 0,
  type: 0,
  ui: 0,
  db: 0,
  api: 0,
  event: 0,
  state: 0,
  function: 0,
  extends: 1,
  implements: 1,
  ActionVerb: 1,
  calls: 1,
  call: 1,
  invokes: 1,
  emit: 1,
  dispatch: 1,
  query: 1,
  mutate: 1,
  render: 1,
  action: 1,
  binds: 1,
  bind: 1,
  '->': 1,
  Visibility: 2,
  HttpMethod: 2,
  ColumnModifier: 2,
  Modifier: 2,
  public: 2,
  private: 2,
  protected: 2,
  readonly: 2,
  override: 2,
  abstract: 2,
  static: 2,
  async: 2,
  get: 2,
  set: 2,
  fk: 2,
  pk: 2,
  unique: 2,
  nullable: 2,
  index: 2,
  default: 2,
  '+': 2,
  '-': 2,
  '#': 2,
  GET: 2,
  POST: 2,
  PUT: 2,
  DELETE: 2,
  PATCH: 2,
  InvocationTarget: 3,
  Type: 4,
  RoutePath: 7,
  String: 7,
  Number: 8,
};

const OBJECT_DECLARATION_PARENTS = new Set([
  'ClassDeclaration',
  'UiDeclaration',
  'TableDeclaration',
  'ApiRouteDeclaration',
  'EventDeclaration',
  'StateDeclaration',
]);

const FUNCTION_DECLARATION_PARENTS = new Set([
  'MethodDeclaration',
  'FunctionDeclaration',
  'StateActionDeclaration',
]);

const PROPERTY_DECLARATION_PARENTS = new Set([
  'PropertyDeclaration',
  'ColumnDeclaration',
  'PropDeclaration',
]);

export function getSemanticTokens(text: string): SemanticToken[] {
  const tree = parser.parse(text);
  const tokens: SemanticToken[] = [];

  tree.cursor().iterate(node => {
    let tType: number | undefined = TOKEN_TYPE_MAP[node.name];
    if (tType === undefined && node.name === 'Identifier') {
      const parent = node.node.parent;
      if (parent) {
        if (OBJECT_DECLARATION_PARENTS.has(parent.name)) {
          let firstId = parent.firstChild;
          while (firstId && firstId.name !== 'Identifier') {
            firstId = firstId.nextSibling;
          }
          if (firstId && firstId.from === node.from) tType = 0;
        } else if (FUNCTION_DECLARATION_PARENTS.has(parent.name)) {
          let firstId = parent.firstChild;
          while (firstId && firstId.name !== 'Identifier') {
            firstId = firstId.nextSibling;
          }
          if (firstId && firstId.from === node.from) tType = 6;
        } else if (PROPERTY_DECLARATION_PARENTS.has(parent.name)) {
          tType = 5;
        } else {
          let curr: LezerNode | null = parent;
          while (curr) {
            if (curr.name === 'Type') {
              tType = 4;
              break;
            }
            curr = curr.parent;
          }
        }
      }
      if (tType === undefined) tType = 5;
    }

    if (tType !== undefined) {
      const startIdx = node.from;
      const endIdx = node.to;

      const beforeText = text.slice(0, startIdx);
      const lines = beforeText.split('\n');
      const line = lines.length - 1;
      const startChar = lines[lines.length - 1].length;
      const length = endIdx - startIdx;

      tokens.push({
        line,
        startChar,
        length,
        tokenType: tType,
        tokenModifiers: 0,
      });
    }
  });

  tokens.sort((a, b) => {
    if (a.line === b.line) return a.startChar - b.startChar;
    return a.line - b.line;
  });

  const filteredTokens: SemanticToken[] = [];
  let lastLine = -1;
  let lastChar = -1;
  let lastLen = 0;

  for (const t of tokens) {
    if (t.line === lastLine && t.startChar < lastChar + lastLen) {
      continue;
    }
    filteredTokens.push(t);
    lastLine = t.line;
    lastChar = t.startChar;
    lastLen = t.length;
  }

  return filteredTokens;
}
