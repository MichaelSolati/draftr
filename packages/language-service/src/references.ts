import {type ArchitectureProject, parser} from '@draftr/core';

import {type ReferencedItem} from './types';

const ENTITY_DECLARATION_NAMES = new Set([
  'ClassDeclaration',
  'UiDeclaration',
  'TableDeclaration',
  'ApiRouteDeclaration',
  'EventDeclaration',
  'StateDeclaration',
]);

/**
 * Extract referenced entities and methods in a snippet for chip rendering.
 */
export function extractReferencedItems(
  snippet: string,
  project?: ArchitectureProject
): ReferencedItem[] {
  const tree = parser.parse(snippet);
  const itemsMap = new Map<string, ReferencedItem>();

  const knownClassNames = new Set(project?.classes.map(c => c.name) || []);
  const knownTableNames = new Set(project?.tables?.map(t => t.name) || []);
  const knownEventNames = new Set(project?.events?.map(e => e.name) || []);

  tree.cursor().iterate(node => {
    if (node.name === 'InvocationTarget') {
      const text = snippet.slice(node.from, node.to);
      const parts = text.split('.');
      const targetName = parts[0];
      const member = parts[1];
      const firstParentChild = node.node.parent?.firstChild;
      const verbText = firstParentChild
        ? snippet.slice(firstParentChild.from, firstParentChild.to).trim()
        : '';
      const kind = knownTableNames.has(targetName)
        ? 'table'
        : knownEventNames.has(targetName) || verbText === 'emit'
          ? 'event'
          : 'class';
      const key = `${targetName}${member ? '.' + member : ''}`;
      if (!itemsMap.has(key)) {
        itemsMap.set(key, {id: `ref-${key}`, name: targetName, member, kind});
      }
    }

    if (node.name === 'FunctionTarget') {
      const name = snippet.slice(node.from, node.to).replace(/^::\s*/, '');
      itemsMap.set(`::${name}`, {id: `ref-::${name}`, name, kind: 'function'});
    }

    if (node.name === 'EndpointTarget') {
      const [name, ...rest] = snippet.slice(node.from, node.to).split(/\s+/);
      const member = rest.join(' ');
      itemsMap.set(`${name} ${member}`, {
        id: `ref-${name} ${member}`,
        name,
        member,
        kind: 'api',
      });
    }

    if (node.name === 'BindsDeclaration') {
      let n = node.node.firstChild;
      while (n) {
        if (n.name === 'Identifier') {
          const s = snippet.slice(n.from, n.to);
          if (!itemsMap.has(s)) {
            itemsMap.set(s, {id: `ref-${s}`, name: s, kind: 'class'});
          }
        }
        n = n.nextSibling;
      }
    }

    if (node.name === 'Type') {
      const cursor = node.node.cursor();
      cursor.iterate(n => {
        if (n.name === 'Identifier') {
          const typeName = snippet.slice(n.from, n.to);
          if (
            knownClassNames.has(typeName) ||
            knownTableNames.has(typeName) ||
            knownEventNames.has(typeName)
          ) {
            const kind = knownTableNames.has(typeName)
              ? 'table'
              : knownEventNames.has(typeName)
                ? 'event'
                : 'class';
            if (!itemsMap.has(typeName)) {
              itemsMap.set(typeName, {
                id: `ref-${typeName}`,
                name: typeName,
                kind,
              });
            }
          }
        }
      });
      return false;
    }

    if (node.name === 'ClassDeclaration') {
      let n = node.node.firstChild;
      let afterExtends = false;
      let afterImplements = false;
      while (n) {
        if (n.name === 'extends') {
          afterExtends = true;
          afterImplements = false;
        } else if (n.name === 'implements') {
          afterImplements = true;
          afterExtends = false;
        } else if (n.name === 'Identifier') {
          if (afterExtends || afterImplements) {
            const name = snippet.slice(n.from, n.to);
            if (!itemsMap.has(name)) {
              itemsMap.set(name, {id: `ref-${name}`, name, kind: 'class'});
            }
          }
        }
        n = n.nextSibling;
      }
    }
    return undefined;
  });

  return Array.from(itemsMap.values());
}

/**
 * Extract exact verbatim raw slice for an entity from raw outline text.
 */
export function extractEntityRawSnippet(
  fullText: string,
  entityName: string
): string | null {
  const tree = parser.parse(fullText);
  let snippet: string | null = null;
  tree.cursor().iterate(node => {
    if (ENTITY_DECLARATION_NAMES.has(node.name)) {
      let n = node.node.firstChild;
      while (n) {
        if (n.name === 'Identifier') {
          const name = fullText.slice(n.from, n.to);
          if (name === entityName) {
            snippet = fullText.slice(node.from, node.to);
            return false;
          }
          break;
        }
        n = n.nextSibling;
      }
    }
    return undefined;
  });
  return snippet;
}
