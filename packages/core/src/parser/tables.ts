import type {SyntaxNode} from '@lezer/common';

import type {ColumnDefinition, ParseContext} from '../types';
import {getChildren, getText} from './utils';

export function handleTableDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  walk: (child: SyntaxNode | null, parentId?: string) => void
): void {
  const name = getText(node.getChild('Identifier'), ctx.text);
  const id = `table-${name}`;
  ctx.result.tables.push({id, name, columns: []});

  let child = node.firstChild;
  while (child) {
    walk(child, id);
    child = child.nextSibling;
  }
}

export function handleColumnDeclaration(
  ctx: ParseContext,
  node: SyntaxNode,
  parentNode?: string
): void {
  const mods = getChildren(node, 'ColumnModifier')
    .map(m => getText(m, ctx.text))
    .map(s => s.toLowerCase());
  const name = getText(node.getChild('Identifier'), ctx.text);
  const isOpt = !!node.getChild('?');
  const typeStr = getText(node.getChild('Type'), ctx.text);

  const isPrimary = mods.includes('pk');
  const isUnique = mods.includes('unique') || isPrimary;
  let isForeignKey = mods.includes('fk');
  const isNullable = mods.includes('nullable') || isOpt;
  const isIndexed = mods.includes('index');
  const isDefault = mods.includes('default');

  let references: ColumnDefinition['references'];
  const dotIdx = typeStr.indexOf('.');
  if (dotIdx !== -1) {
    const refTable = typeStr.slice(0, dotIdx).trim();
    const refCol = typeStr.slice(dotIdx + 1).trim();
    references = {table: refTable, column: refCol};
    isForeignKey = true;
    if (parentNode) {
      ctx.result.connections.push({
        id: `edge-${parentNode}-${name}->${refTable}.${refCol}`,
        sourceId: parentNode,
        sourceMember: name,
        targetId: `table-${refTable}`,
        targetMember: refCol,
        type: 'foreignKey',
      });
    }
  }

  const fkTarget = node.getChild('InvocationTarget');
  if (fkTarget) {
    const fkStr = getText(fkTarget, ctx.text);
    if (fkStr.includes('.')) {
      const parts = fkStr.split('.');
      const refTable = parts[0].trim();
      const refCol = parts[1].trim();
      references = {table: refTable, column: refCol};
      isForeignKey = true;
      if (parentNode) {
        ctx.result.connections.push({
          id: `edge-${parentNode}-${name}->${refTable}.${refCol}`,
          sourceId: parentNode,
          sourceMember: name,
          targetId: `table-${refTable}`,
          targetMember: refCol,
          type: 'foreignKey',
        });
      }
    }
  }

  const t = ctx.result.tables.find(tbl => tbl.id === parentNode);
  if (t) {
    t.columns.push({
      name,
      type: typeStr,
      isPrimary,
      isUnique,
      isForeignKey,
      isNullable: isNullable || undefined,
      isIndexed: isIndexed || undefined,
      defaultValue: isDefault ? 'default' : undefined,
      references,
    });
  }
}
