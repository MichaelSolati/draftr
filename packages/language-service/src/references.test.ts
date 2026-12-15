import {type ArchitectureProject} from '@draftr/core';
import {describe, expect, it} from 'vitest';

import {extractEntityRawSnippet, extractReferencedItems} from './references';

const mockProject: ArchitectureProject = {
  id: 'proj-1',
  name: 'Test Project',
  rawOutlineText: '',
  classes: [
    {
      id: 'cls-1',
      name: 'UserRecord',
      kind: 'class',
      methods: [],
      properties: [],
    },
  ],
  tables: [
    {
      id: 'tbl-1',
      name: 'OrdersTable',
      columns: [],
    },
  ],
  events: [
    {
      id: 'ev-1',
      name: 'OrderCreated',
      targets: [],
    },
  ],
  uiComponents: [],
  apiRoutes: [],
  states: [],
  connections: [],
  createdAt: 0,
  updatedAt: 0,
};

describe('references', () => {
  describe('extractReferencedItems', () => {
    it('extracts class and table invocation targets, binds, types, emits, and inheritance', () => {
      const snippet = `class OrderService extends BaseService implements IOrderService
  public create(user: UserRecord, row: OrdersTable, ev: OrderCreated): void
    call PaymentGateway.charge
    query OrdersTable.insert
    emit OrderCreated

ui OrderView
  bind OrderService
  emit OrderSubmitted
`;
      const refs = extractReferencedItems(snippet, mockProject);

      expect(refs).toEqual(
        expect.arrayContaining([
          expect.objectContaining({name: 'BaseService', kind: 'class'}),
          expect.objectContaining({name: 'IOrderService', kind: 'class'}),
          expect.objectContaining({name: 'UserRecord', kind: 'class'}),
          expect.objectContaining({name: 'OrdersTable', kind: 'table'}),
          expect.objectContaining({name: 'OrderCreated', kind: 'event'}),
          expect.objectContaining({name: 'OrderSubmitted', kind: 'event'}),
          expect.objectContaining({
            name: 'PaymentGateway',
            member: 'charge',
            kind: 'class',
          }),
          expect.objectContaining({
            name: 'OrdersTable',
            member: 'insert',
            kind: 'table',
          }),
          expect.objectContaining({name: 'OrderService', kind: 'class'}),
        ])
      );
    });

    it('handles snippets without a project context and avoids duplicate entries', () => {
      const snippet = `class OrderService extends BaseService
  public run(): void
    call Helper
    call Helper
    emit TaskDone
    emit TaskDone
`;
      const refs = extractReferencedItems(snippet);
      expect(refs.filter(r => r.name === 'Helper')).toHaveLength(1);
      expect(refs.filter(r => r.name === 'TaskDone')).toHaveLength(1);
    });
  });

  describe('extractEntityRawSnippet', () => {
    const outline = `class OrderService
  public checkout(): boolean

ui CheckoutButton
  bind OrderService

db OrdersTable
  pk id: uuid
`;

    it('extracts the exact raw declaration block for a matching entity name', () => {
      const snippet = extractEntityRawSnippet(outline, 'CheckoutButton');
      expect(snippet).toContain('ui CheckoutButton');
      expect(snippet).toContain('bind OrderService');
      expect(snippet).not.toContain('OrdersTable');
    });

    it('returns null when entity is not found', () => {
      expect(extractEntityRawSnippet(outline, 'NonExistent')).toBeNull();
    });
  });

  it('extracts function and endpoint calls', () => {
    const items = extractReferencedItems(
      'class A\n  run(): void\n    call ::helper\n    call Orders POST /orders\n'
    );
    expect(items).toEqual([
      {id: 'ref-::helper', name: 'helper', kind: 'function'},
      {
        id: 'ref-Orders POST /orders',
        name: 'Orders',
        member: 'POST /orders',
        kind: 'api',
      },
    ]);
  });
});
