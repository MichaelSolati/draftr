import {describe, expect, it} from 'vitest';

import {parseOutline} from '../parser';
import type {ArchitectureProject} from '../types';
import {checkInvocationTargets} from './calls';
import {createEntityContext} from './context';

describe('checkInvocationTargets', () => {
  it('detects unresolved method targets in classes', () => {
    const project: ArchitectureProject = {
      id: 'proj',
      name: 'Unresolved Targets',
      rawOutlineText: '',
      classes: [
        {
          id: 'cls-1',
          name: 'OrderService',
          kind: 'class',
          properties: [],
          methods: [
            {
              name: 'process',
              returnType: 'void',
              visibility: 'public',
              parameters: [],
              calls: [
                {
                  targetClass: 'NonExistentService',
                  targetMethod: 'run',
                  verb: 'call',
                },
              ],
            },
          ],
        },
      ],
      uiComponents: [],
      connections: [],
      createdAt: 0,
      updatedAt: 0,
    };

    const ctx = createEntityContext(project);
    const issues = checkInvocationTargets(project, ctx);

    expect(issues.length).toBe(1);
    expect(issues[0].title).toBe('Unresolved Call Target');
    expect(issues[0].description).toContain('NonExistentService');
  });

  it('detects unresolved targets in top-level functions', () => {
    const project: ArchitectureProject = {
      id: 'proj',
      name: 'Function Target Test',
      rawOutlineText: '',
      classes: [],
      functions: [
        {
          id: 'fn-1',
          name: 'batchJob',
          visibility: 'public',
          parameters: [],
          returnType: 'void',
          calls: [
            {targetClass: 'MissingService', targetMethod: 'run', verb: 'call'},
          ],
        },
      ],
      uiComponents: [],
      connections: [],
      createdAt: 0,
      updatedAt: 0,
    };

    const ctx = createEntityContext(project);
    const issues = checkInvocationTargets(project, ctx);

    expect(issues.length).toBe(1);
    expect(issues[0].description).toContain('MissingService');
  });

  it('validates calls with specific verbs targeting their respective entity types', () => {
    const project: ArchitectureProject = {
      id: 'proj',
      name: 'Verb Validation',
      rawOutlineText: '',
      classes: [
        {
          id: 'cls-order',
          name: 'OrderService',
          kind: 'class',
          properties: [],
          methods: [
            {
              name: 'create',
              returnType: 'void',
              visibility: 'public',
              parameters: [],
              calls: [
                {
                  targetClass: 'OrdersTable',
                  targetMethod: 'insert',
                  verb: 'query',
                },
                {
                  targetClass: 'OrdersTable',
                  targetMethod: 'update',
                  verb: 'mutate',
                },
                {
                  targetClass: 'CartState',
                  targetMethod: 'clear',
                  verb: 'dispatch',
                },
                {
                  targetClass: 'OrderCreated',
                  targetMethod: 'on',
                  verb: 'emit',
                },
                {
                  targetClass: 'OrderSummary',
                  targetMethod: 'mount',
                  verb: 'render',
                },
                {
                  targetClass: 'ui.OrderSummary',
                  targetMethod: 'mount',
                  verb: 'render',
                },
                {
                  targetClass: 'PaymentGateway',
                  targetMethod: 'charge',
                  verb: 'call',
                },
                {
                  targetClass: 'sendReceipt',
                  targetMethod: '',
                  targetKind: 'function',
                  verb: 'call',
                },
                {
                  targetClass: '/api/v1/orders',
                  targetMethod: 'POST /api/v1/orders',
                  targetKind: 'endpoint',
                  verb: 'call',
                },
                {
                  targetClass: 'OrderService',
                  targetMethod: 'self',
                },
              ],
            },
          ],
        },
        {
          id: 'cls-pay',
          name: 'PaymentGateway',
          kind: 'class',
          properties: [],
          methods: [
            {
              name: 'charge',
              returnType: 'void',
              visibility: 'public',
              parameters: [],
            },
          ],
        },
      ],
      tables: [{id: 'tbl-orders', name: 'OrdersTable', columns: []}],
      states: [{id: 'st-cart', name: 'CartState', fields: []}],
      events: [{id: 'evt-order', name: 'OrderCreated', targets: []}],
      uiComponents: [
        {
          id: 'ui-summary',
          name: 'OrderSummary',
          children: [],
          boundLogicEntities: [],
        },
      ],
      functions: [
        {
          id: 'fn-receipt',
          name: 'sendReceipt',
          visibility: 'public',
          parameters: [],
          returnType: 'void',
        },
      ],
      apiRoutes: [
        {
          id: 'route-orders',
          path: '/api/v1/orders',
          endpoints: [{method: 'POST', name: '/api/v1/orders'}],
        },
      ],
      connections: [],
      createdAt: 0,
      updatedAt: 0,
    };

    const ctx = createEntityContext(project);
    const issues = checkInvocationTargets(project, ctx);

    expect(issues).toEqual([]);
  });

  it('ignores calls with empty targetClass', () => {
    const project: ArchitectureProject = {
      id: 'proj',
      name: 'Empty Target',
      rawOutlineText: '',
      classes: [
        {
          id: 'cls-1',
          name: 'EmptyService',
          kind: 'class',
          properties: [],
          methods: [
            {
              name: 'run',
              returnType: 'void',
              visibility: 'public',
              parameters: [],
              calls: [{targetClass: '', targetMethod: ''}],
            },
          ],
        },
      ],
      uiComponents: [],
      connections: [],
      createdAt: 0,
      updatedAt: 0,
    };

    const ctx = createEntityContext(project);
    const issues = checkInvocationTargets(project, ctx);

    expect(issues).toEqual([]);
  });
});

describe('checkInvocationTargets on parsed specs', () => {
  const check = (text: string) => {
    const project = {
      ...parseOutline(text),
      id: 'p',
      name: 'p',
      rawOutlineText: text,
      createdAt: 0,
      updatedAt: 0,
    } as ArchitectureProject;
    return checkInvocationTargets(project, createEntityContext(project)).map(
      i => i.description
    );
  };

  it('accepts valid method, function, and endpoint calls', () => {
    expect(
      check(`
function helper(): void

api Orders
  POST /orders(item: Item): Order

class R
  save(): void

class S
  own(): void
  run(): void
    call own
    call R.save
    call ::helper

ui Cart
  call Orders POST /orders
`)
    ).toEqual([]);
  });

  it('reports a method the class does not have', () => {
    expect(
      check(
        'class R\n  save(): void\n\nclass S\n  run(): void\n    call R.nope\n    call missing\n'
      )
    ).toEqual([
      '"S.run()" calls "R.nope", but "R" has no method "nope"',
      '"S.run()" calls "S.missing", but "S" has no method "missing"',
    ]);
  });

  it('reports a function name used as a class', () => {
    expect(
      check(
        'function helper(): void\n\nclass S\n  run(): void\n    call helper.run\n'
      )
    ).toEqual(['"S.run()" calls no class named "helper"']);
  });

  it('reports a missing function or endpoint', () => {
    expect(
      check(
        'api Orders\n  POST /orders(): Order\n\nclass S\n  run(): void\n    call ::nope\n    call Orders GET /orders\n'
      )
    ).toEqual([
      '"S.run()" calls no function named "nope"',
      '"S.run()" calls no endpoint "GET /orders" on "Orders"',
    ]);
  });

  it('points an API called like a class at the endpoint form', () => {
    expect(
      check(
        'api Orders\n  POST /orders(): Order\n\nui Cart\n  call Orders.create\n'
      )
    ).toEqual([
      '"Cart" calls no class named "Orders"; call an API endpoint with "Orders VERB /path"',
    ]);
  });

  it('checks event and endpoint handlers', () => {
    expect(
      check(
        'class M\n  send(): void\n\nevent Ping(string)\n  call M.nope\n  call ::gone\n'
      )
    ).toEqual([
      '"Ping" calls "M.nope", but "M" has no method "nope"',
      '"Ping" calls no function named "gone"',
    ]);
  });

  it('reports a repeated call once', () => {
    expect(
      check('class S\n  run(): void\n    call R.x\n    call R.x\n')
    ).toHaveLength(1);
  });
});
