import {type ArchitectureProject, parser} from '@draftr/core';

import {type ActiveTokenInfo, type AutocompleteItem} from './types';

type LezerNode = ReturnType<ReturnType<typeof parser.parse>['resolveInner']>;

/**
 * Common primitive and utility types for code autocomplete
 */
export const COMMON_TYPES = [
  'string',
  'number',
  'boolean',
  'void',
  'any',
  'unknown',
  'null',
  'undefined',
  'Date',
  'Record<string, any>',
  'Promise<void>',
  'uuid',
];

/**
 * Top-level DSL keywords
 */
export const DSL_KEYWORDS = [
  {label: 'class', detail: 'Class or service definition'},
  {label: 'abstract', detail: 'Abstract class definition'},
  {label: 'interface', detail: 'Interface definition'},
  {label: 'function', detail: 'Standalone function definition'},
  {label: 'extends', detail: 'Inherit from base class'},
  {label: 'implements', detail: 'Implement interface contract'},
  {label: 'override', detail: 'Override base class member'},
  {label: 'type', detail: 'Type alias'},
  {label: 'ui', detail: 'UI Component declaration'},
  {label: 'db', detail: 'Database table declaration'},
  {label: 'api', detail: 'REST API route declaration'},
  {label: 'event', detail: 'Event emission declaration'},
  {label: 'state', detail: 'State store slice declaration'},
  {label: 'bind', detail: 'Bind service to UI component'},
  {label: 'call', detail: 'Invoke class method, API, or function'},
  {label: 'emit', detail: 'Emit event message or UI event'},
  {label: 'dispatch', detail: 'Dispatch state action or mutation'},
  {label: 'query', detail: 'Query database table'},
  {label: 'mutate', detail: 'Mutate database table'},
  {label: 'render', detail: 'Render child UI component'},
  {label: 'prop', detail: 'UI component prop definition'},
  {label: 'action', detail: 'State action definition'},
  {label: 'static', detail: 'Static member modifier'},
  {label: 'async', detail: 'Async method modifier'},
  {label: 'public', detail: 'Public member visibility'},
  {label: 'private', detail: 'Private member visibility'},
  {label: 'protected', detail: 'Protected member visibility'},
  {label: 'readonly', detail: 'Readonly property modifier'},
  {label: 'get', detail: 'Getter accessor'},
  {label: 'set', detail: 'Setter accessor'},
  {label: 'pk', detail: 'Primary key modifier'},
  {label: 'fk', detail: 'Foreign key modifier'},
  {label: 'unique', detail: 'Unique column constraint'},
  {label: 'nullable', detail: 'Nullable column constraint'},
  {label: 'index', detail: 'Database index constraint'},
  {label: 'default', detail: 'Column default value constraint'},
  {label: 'GET', detail: 'HTTP GET endpoint'},
  {label: 'POST', detail: 'HTTP POST endpoint'},
  {label: 'PUT', detail: 'HTTP PUT endpoint'},
  {label: 'DELETE', detail: 'HTTP DELETE endpoint'},
  {label: 'PATCH', detail: 'HTTP PATCH endpoint'},
];

const ACTION_OR_CALL_NODE_NAMES = new Set([
  'ActionDeclaration',
  'ActionVerb',
  'InvocationTarget',
  'FunctionTarget',
  'EndpointTarget',
  'BindsDeclaration',
]);

const PREV_SIBLING_ACTION_NAMES = new Set(['ActionVerb', 'BindsDeclaration']);

const ACTION_VERB_REGEX =
  /^(->|call|bind|emit|dispatch|query|mutate|render|-)$/;

/**
 * Extract active word prefix and context before cursor
 */
export function getActiveTokenInfo(
  fullText: string,
  cursorOffset: number
): ActiveTokenInfo {
  const lineStart = fullText.lastIndexOf('\n', cursorOffset - 1) + 1;
  const line = fullText.slice(lineStart, cursorOffset);
  const col = cursorOffset - lineStart;

  const tree = parser.parse(fullText);
  const node = tree.resolveInner(cursorOffset, -1);

  let isAfterArrowOrCall = false;
  let isAfterColon = false;

  let curr: LezerNode | null = node;
  while (curr) {
    if (ACTION_OR_CALL_NODE_NAMES.has(curr.name)) {
      isAfterArrowOrCall = true;
    }
    if (
      curr.name === 'Type' ||
      curr.name === ':' ||
      (curr.prevSibling && curr.prevSibling.name === ':')
    ) {
      isAfterColon = true;
    }
    curr = curr.parent;
  }

  if (!isAfterArrowOrCall) {
    let c: LezerNode | null = node;
    while (c && !isAfterArrowOrCall) {
      let prev = c.prevSibling;
      while (prev) {
        if (PREV_SIBLING_ACTION_NAMES.has(prev.name)) {
          isAfterArrowOrCall = true;
          break;
        }
        if (prev.type.isError) {
          const text = fullText.slice(prev.from, prev.to).trim();
          if (ACTION_VERB_REGEX.test(text)) {
            isAfterArrowOrCall = true;
            break;
          }
        }
        prev = prev.prevSibling;
      }
      c = c.parent;
    }
  }

  if (!isAfterColon) {
    let c: LezerNode | null = node;
    while (c && !isAfterColon) {
      let prev = c.prevSibling;
      while (prev) {
        if (prev.name === ':') {
          isAfterColon = true;
          break;
        }
        if (
          prev.type.isError &&
          fullText.slice(prev.from, prev.to).includes(':')
        ) {
          isAfterColon = true;
          break;
        }
        prev = prev.prevSibling;
      }
      c = c.parent;
    }
  }

  const match = line.match(/(::[A-Za-z0-9_]*|[-+#A-Za-z0-9_$.]+)$/);
  const prefix = match ? match[1] : '';

  const isSubBullet =
    /^[ \t]*(-|->|call|bind|emit|dispatch|query|mutate|render)[ \t]+/.test(
      line
    );
  const isLineStart = /^[ \t]*[-+#A-Za-z0-9_$.]*$/.test(line);

  return {
    prefix,
    line,
    col,
    isAfterArrowOrCall,
    isAfterColon,
    isSubBullet,
    isLineStart,
  };
}

/**
 * Compute autocomplete suggestions based on current token and project context
 */
export function getAutocompleteSuggestions(
  tokenInfo: ActiveTokenInfo,
  project?: ArchitectureProject
): AutocompleteItem[] {
  const {prefix, isAfterArrowOrCall, isAfterColon} = tokenInfo;
  const query = prefix.toLowerCase();
  const suggestions: AutocompleteItem[] = [];

  if (prefix.includes('.')) {
    const [targetName, memberPrefix] = prefix.split('.');
    const memberQuery = (memberPrefix || '').toLowerCase();

    const targetClass = project?.classes.find(
      c => c.name.toLowerCase() === targetName.toLowerCase()
    );
    if (targetClass) {
      targetClass.methods.forEach(m => {
        if (!memberQuery || m.name.toLowerCase().startsWith(memberQuery)) {
          suggestions.push({
            label: `${m.name}()`,
            kind: 'method',
            insertText: `${targetName}.${m.name}()`,
            detail: `${targetClass.name}.${m.name}(): ${m.returnType}`,
          });
        }
      });
      targetClass.properties?.forEach(p => {
        if (!memberQuery || p.name.toLowerCase().startsWith(memberQuery)) {
          suggestions.push({
            label: p.name,
            kind: 'method',
            insertText: `${targetName}.${p.name}`,
            detail: `${targetClass.name}.${p.name}: ${p.type}`,
          });
        }
      });
    }

    const targetTable = project?.tables?.find(
      t => t.name.toLowerCase() === targetName.toLowerCase()
    );
    if (targetTable) {
      targetTable.columns.forEach(col => {
        if (!memberQuery || col.name.toLowerCase().startsWith(memberQuery)) {
          suggestions.push({
            label: col.name,
            kind: 'type',
            insertText: `${targetName}.${col.name}`,
            detail: `${targetTable.name}.${col.name}: ${col.type}`,
          });
        }
      });
    }

    return suggestions;
  }

  if (isAfterArrowOrCall && prefix.startsWith('::')) {
    const fnQuery = prefix.slice(2).toLowerCase();
    project?.functions?.forEach(fn => {
      if (!fnQuery || fn.name.toLowerCase().includes(fnQuery)) {
        suggestions.push({
          label: `::${fn.name}`,
          kind: 'method',
          insertText: `::${fn.name}`,
          detail: `Call ${fn.name}(): ${fn.returnType}`,
        });
      }
    });
    return suggestions.slice(0, 8);
  }

  if (isAfterArrowOrCall) {
    project?.functions?.forEach(fn => {
      const label = `::${fn.name}`;
      if (!query || label.toLowerCase().includes(query)) {
        suggestions.push({
          label,
          kind: 'method',
          insertText: label,
          detail: `Call ${fn.name}(): ${fn.returnType}`,
        });
      }
    });
    project?.apiRoutes?.forEach(route => {
      route.endpoints.forEach(ep => {
        const call = `${route.path} ${ep.method} ${ep.name}`;
        if (!query || call.toLowerCase().includes(query)) {
          suggestions.push({
            label: call,
            kind: 'method',
            insertText: call,
            detail: `Call ${ep.method} ${ep.name}`,
          });
        }
      });
    });
    project?.classes.forEach(cls => {
      if (!query || cls.name.toLowerCase().includes(query)) {
        suggestions.push({
          label: cls.name,
          kind: 'class',
          insertText: cls.name,
          detail: `Class ${cls.name}`,
        });
      }
      cls.methods.forEach(m => {
        const fullCall = `${cls.name}.${m.name}`;
        if (!query || fullCall.toLowerCase().includes(query)) {
          suggestions.push({
            label: fullCall,
            kind: 'method',
            insertText: `${fullCall}()`,
            detail: `Invoke ${cls.name}.${m.name}(): ${m.returnType}`,
          });
        }
      });
    });

    project?.tables?.forEach(tbl => {
      if (!query || tbl.name.toLowerCase().includes(query)) {
        suggestions.push({
          label: tbl.name,
          kind: 'table',
          insertText: tbl.name,
          detail: `Table ${tbl.name}`,
        });
      }
    });

    return suggestions.slice(0, 8);
  }

  if (isAfterColon) {
    COMMON_TYPES.forEach(t => {
      if (!query || t.toLowerCase().startsWith(query)) {
        suggestions.push({
          label: t,
          kind: 'type',
          insertText: t,
          detail: 'Primitive type',
        });
      }
    });

    project?.classes.forEach(c => {
      if (!query || c.name.toLowerCase().startsWith(query)) {
        suggestions.push({
          label: c.name,
          kind: 'class',
          insertText: c.name,
          detail: `Entity type ${c.name}`,
        });
      }
    });

    project?.tables?.forEach(t => {
      if (!query || t.name.toLowerCase().startsWith(query)) {
        suggestions.push({
          label: t.name,
          kind: 'table',
          insertText: t.name,
          detail: `Table record ${t.name}`,
        });
      }
    });

    return suggestions.slice(0, 8);
  }

  if (tokenInfo.isLineStart) {
    const memberModifiers = [
      {
        label: '+ (public)',
        insertText: 'public ',
        detail: 'Shortcut for public',
      },
      {
        label: '- (private)',
        insertText: 'private ',
        detail: 'Shortcut for private',
      },
      {
        label: '# (protected)',
        insertText: 'protected ',
        detail: 'Shortcut for protected',
      },
      {label: 'public', insertText: 'public ', detail: 'Public modifier'},
      {label: 'private', insertText: 'private ', detail: 'Private modifier'},
      {
        label: 'protected',
        insertText: 'protected ',
        detail: 'Protected modifier',
      },
      {label: 'readonly', insertText: 'readonly ', detail: 'Readonly property'},
    ];

    if (!prefix || prefix === '+' || prefix === '-' || prefix === '#') {
      memberModifiers.forEach(m => {
        if (
          !prefix ||
          m.label.startsWith(prefix) ||
          m.insertText.startsWith(prefix)
        ) {
          suggestions.push({
            label: m.label,
            kind: 'keyword',
            insertText: m.insertText,
            detail: m.detail,
          });
        }
      });
    }
  }

  if (query.length > 0 && !['+', '-', '#'].includes(query)) {
    DSL_KEYWORDS.forEach(kw => {
      if (kw.label.toLowerCase().startsWith(query)) {
        suggestions.push({
          label: kw.label,
          kind: 'keyword',
          insertText: kw.label,
          detail: kw.detail,
        });
      }
    });

    project?.classes.forEach(cls => {
      if (cls.name.toLowerCase().startsWith(query)) {
        suggestions.push({
          label: cls.name,
          kind: 'class',
          insertText: cls.name,
          detail: `Class ${cls.name}`,
        });
      }
    });

    project?.tables?.forEach(tbl => {
      if (tbl.name.toLowerCase().startsWith(query)) {
        suggestions.push({
          label: tbl.name,
          kind: 'table',
          insertText: tbl.name,
          detail: `Table ${tbl.name}`,
        });
      }
    });

    project?.uiComponents.forEach(ui => {
      if (ui.name.toLowerCase().startsWith(query)) {
        suggestions.push({
          label: ui.name,
          kind: 'keyword',
          insertText: ui.name,
          detail: `UI Component ${ui.name}`,
        });
      }
    });
  }

  return suggestions.slice(0, 8);
}

/**
 * Convenience helper to compute completions directly from current line and cursor offset.
 */
export function suggestCompletions(
  fullText: string,
  cursorOffset: number,
  project?: ArchitectureProject
): AutocompleteItem[] {
  const tokenInfo = getActiveTokenInfo(fullText, cursorOffset);
  return getAutocompleteSuggestions(tokenInfo, project);
}
