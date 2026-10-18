import {describe, expect, it} from 'vitest';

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
                  targetMethod: 'send',
                  verb: 'call',
                },
                {
                  targetClass: '/api/v1/orders',
                  targetMethod: 'post',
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
          methods: [],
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
      apiRoutes: [{id: 'route-orders', path: '/api/v1/orders', endpoints: []}],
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
