import {describe, expect, it} from 'vitest';

import type {UIComponentSpec} from '../types';
import {checkLayerBoundaries} from './boundaries';

describe('checkLayerBoundaries', () => {
  it('flags UI components directly binding to database tables', () => {
    const uiComponents: UIComponentSpec[] = [
      {
        id: 'ui-order',
        name: 'OrderView',
        children: [],
        boundLogicEntities: ['OrdersTable'],
      },
    ];

    const knownTableNames = new Set(['OrdersTable']);
    const knownClassNames = new Set<string>();

    const issues = checkLayerBoundaries(
      uiComponents,
      knownTableNames,
      knownClassNames
    );

    expect(issues.length).toBe(1);
    expect(issues[0].title).toBe('Architectural Layer Boundary Violation');
    expect(issues[0].description).toContain('OrdersTable');
    expect(issues[0].affectedEntityId).toBe('ui-order');
  });

  it('permits UI components binding to services/classes', () => {
    const uiComponents: UIComponentSpec[] = [
      {
        id: 'ui-order',
        name: 'OrderView',
        children: [],
        boundLogicEntities: ['OrderService'],
      },
    ];

    const knownTableNames = new Set(['OrdersTable']);
    const knownClassNames = new Set(['OrderService']);

    const issues = checkLayerBoundaries(
      uiComponents,
      knownTableNames,
      knownClassNames
    );

    expect(issues).toEqual([]);
  });

  it('handles undefined or empty UI components list', () => {
    expect(checkLayerBoundaries(undefined, new Set(), new Set())).toEqual([]);
    expect(checkLayerBoundaries([], new Set(), new Set())).toEqual([]);
  });
});
