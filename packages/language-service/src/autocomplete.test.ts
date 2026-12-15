import {type ArchitectureProject} from '@draftr/core';
import {describe, expect, it} from 'vitest';

import {
  COMMON_TYPES,
  DSL_KEYWORDS,
  getActiveTokenInfo,
  getAutocompleteSuggestions,
  suggestCompletions,
} from './autocomplete';

const mockProject: ArchitectureProject = {
  id: 'proj-1',
  name: 'Test Project',
  rawOutlineText: '',
  classes: [
    {
      id: 'cls-1',
      name: 'OrderService',
      kind: 'class',
      methods: [
        {
          name: 'checkout',
          visibility: 'public',
          returnType: 'boolean',
          parameters: [],
          calls: [],
        },
      ],
      properties: [
        {
          name: 'orderCount',
          visibility: 'public',
          type: 'number',
        },
      ],
    },
  ],
  tables: [
    {
      id: 'tbl-1',
      name: 'OrdersTable',
      columns: [
        {
          name: 'id',
          type: 'uuid',
          isPrimary: true,
        },
      ],
    },
  ],
  uiComponents: [
    {
      id: 'ui-1',
      name: 'OrderCard',
      children: [],
      boundLogicEntities: ['OrderService'],
    },
  ],
  apiRoutes: [],
  events: [],
  states: [],
  connections: [],
  createdAt: 0,
  updatedAt: 0,
};

describe('autocomplete', () => {
  it('exposes COMMON_TYPES and DSL_KEYWORDS', () => {
    expect(COMMON_TYPES).toContain('string');
    expect(DSL_KEYWORDS.some(k => k.label === 'class')).toBe(true);
  });

  describe('getActiveTokenInfo', () => {
    it('detects invocation context when cursor is inside or after an action verb', () => {
      const text = 'class A\n  public run(): void\n    call Order';
      const info = getActiveTokenInfo(text, text.length);
      expect(info.prefix).toBe('Order');
      expect(info.isAfterArrowOrCall).toBe(true);
      expect(info.isSubBullet).toBe(true);
    });

    it('detects invocation context via previous sibling when verb is followed by incomplete token', () => {
      const text = 'class A\n  public run(): void\n    call !';
      const info = getActiveTokenInfo(text, text.length);
      expect(info.isAfterArrowOrCall).toBe(true);
    });

    it('detects invocation context when error node contains an action verb', () => {
      const text = '-> x';
      const info = getActiveTokenInfo(text, text.length);
      expect(info.isAfterArrowOrCall).toBe(true);
    });

    it('detects type context after colon on property or method return type', () => {
      const text = 'class A\n  public id: str';
      const info = getActiveTokenInfo(text, text.length);
      expect(info.prefix).toBe('str');
      expect(info.isAfterColon).toBe(true);
    });

    it('detects type context immediately after colon with trailing space', () => {
      const text = 'class A\n  public id:';
      const info = getActiveTokenInfo(text, text.length);
      expect(info.isAfterColon).toBe(true);
    });

    it('detects type context when error node contains colon', () => {
      const text = ': x';
      const info = getActiveTokenInfo(text, text.length);
      expect(info.isAfterColon).toBe(true);
    });
  });

  describe('getAutocompleteSuggestions & suggestCompletions', () => {
    it('suggests class methods and properties after dot notation', () => {
      const text = 'class A\n  public run(): void\n    call OrderService.';
      const items = suggestCompletions(text, text.length, mockProject);
      expect(items.map(i => i.label)).toContain('checkout()');
      expect(items.map(i => i.label)).toContain('orderCount');
    });

    it('filters class members after dot notation with prefix', () => {
      const text = 'class A\n  public run(): void\n    call OrderService.ch';
      const items = suggestCompletions(text, text.length, mockProject);
      expect(items).toHaveLength(1);
      expect(items[0].insertText).toBe('OrderService.checkout()');
    });

    it('suggests table columns after dot notation on a table', () => {
      const text = 'class A\n  public run(): void\n    query OrdersTable.i';
      const items = suggestCompletions(text, text.length, mockProject);
      expect(items).toHaveLength(1);
      expect(items[0].insertText).toBe('OrdersTable.id');
    });

    it('suggests classes, methods, and tables in invocation context', () => {
      const text = 'class A\n  public run(): void\n    call Order';
      const items = suggestCompletions(text, text.length, mockProject);
      expect(items.some(i => i.label === 'OrderService')).toBe(true);
      expect(items.some(i => i.label === 'OrderService.checkout')).toBe(true);
      expect(items.some(i => i.label === 'OrdersTable')).toBe(true);
    });

    it('suggests primitive types, classes, and tables after colon', () => {
      const text = 'class A\n  public field:';
      const items = suggestCompletions(text, text.length, mockProject);
      expect(items.some(i => i.label === 'string')).toBe(true);
    });

    it('filters entity types after colon by query', () => {
      const text = 'class A\n  public field: Order';
      const items = suggestCompletions(text, text.length, mockProject);
      expect(items.some(i => i.label === 'OrderService')).toBe(true);
      expect(items.some(i => i.label === 'OrdersTable')).toBe(true);
    });

    it('suggests visibility shortcuts at empty line start or after + / - / #', () => {
      const emptyItems = suggestCompletions('  ', 2, mockProject);
      expect(emptyItems.some(i => i.label === '+ (public)')).toBe(true);

      const plusItems = suggestCompletions('  +', 3, mockProject);
      expect(plusItems.some(i => i.insertText === 'public ')).toBe(true);
    });

    it('suggests keywords, classes, tables, and UI components for general prefixes', () => {
      const kwItems = suggestCompletions('cla', 3, mockProject);
      expect(kwItems.some(i => i.label === 'class')).toBe(true);

      const entityItems = suggestCompletions('Order', 5, mockProject);
      expect(entityItems.some(i => i.label === 'OrderService')).toBe(true);
      expect(entityItems.some(i => i.label === 'OrdersTable')).toBe(true);
      expect(entityItems.some(i => i.label === 'OrderCard')).toBe(true);
    });

    it('works when project is undefined', () => {
      const tokenInfo = getActiveTokenInfo('cla', 3);
      const items = getAutocompleteSuggestions(tokenInfo);
      expect(items.some(i => i.label === 'class')).toBe(true);
    });
  });

  describe('function and endpoint calls', () => {
    const project = {
      ...mockProject,
      functions: [
        {
          id: 'func-helper',
          name: 'helper',
          visibility: 'public' as const,
          parameters: [],
          returnType: 'string',
        },
      ],
      apiRoutes: [
        {
          id: 'api-Orders',
          path: 'Orders',
          endpoints: [{method: 'POST' as const, name: '/orders'}],
        },
      ],
    };

    it('offers functions after "::"', () => {
      const text = 'class A\n  run(): void\n    call ::he';
      const info = getActiveTokenInfo(text, text.length);
      expect(info.prefix).toBe('::he');
      expect(info.isAfterArrowOrCall).toBe(true);
      expect(
        getAutocompleteSuggestions(info, project).map(s => s.insertText)
      ).toEqual(['::helper']);
    });

    it('offers functions and endpoints after a call verb', () => {
      const text = 'ui V\n  call ';
      const info = getActiveTokenInfo(text, text.length);
      const inserts = getAutocompleteSuggestions(info, project).map(
        s => s.insertText
      );
      expect(inserts).toContain('::helper');
      expect(inserts).toContain('Orders POST /orders');
    });
  });
});
