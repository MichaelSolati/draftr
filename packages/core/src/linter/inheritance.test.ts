import {describe, expect, it} from 'vitest';

import type {ClassSpec} from '../types';
import {checkInheritanceHierarchy} from './inheritance';

describe('checkInheritanceHierarchy', () => {
  it('detects unresolved superclass and interface targets', () => {
    const classes: ClassSpec[] = [
      {
        id: 'cls-car',
        name: 'SportsCar',
        kind: 'class',
        properties: [],
        superClass: 'MissingVehicle',
        interfaces: ['MissingTrackReady', 'IDrivable'],
        methods: [],
      },
      {
        id: 'iface-drivable',
        name: 'IDrivable',
        kind: 'interface',
        properties: [],
        methods: [],
      },
    ];

    const knownClassNames = new Set(['SportsCar', 'IDrivable']);
    const issues = checkInheritanceHierarchy(classes, knownClassNames);

    expect(
      issues.some(
        i =>
          i.title === 'Unresolved Inheritance Target' &&
          i.description.includes('MissingVehicle')
      )
    ).toBe(true);
    expect(
      issues.some(
        i =>
          i.title === 'Unresolved Interface Target' &&
          i.description.includes('MissingTrackReady')
      )
    ).toBe(true);
    expect(
      issues.some(
        i =>
          i.title === 'Unresolved Interface Target' &&
          i.description.includes('IDrivable')
      )
    ).toBe(false);
  });

  it('detects circular inheritance chains', () => {
    const classes: ClassSpec[] = [
      {
        id: 'cls-x',
        name: 'NodeX',
        kind: 'class',
        properties: [],
        superClass: 'NodeY',
        methods: [],
      },
      {
        id: 'cls-y',
        name: 'NodeY',
        kind: 'class',
        properties: [],
        superClass: 'NodeZ',
        methods: [],
      },
      {
        id: 'cls-z',
        name: 'NodeZ',
        kind: 'class',
        properties: [],
        superClass: 'NodeX',
        methods: [],
      },
    ];

    const knownClassNames = new Set(['NodeX', 'NodeY', 'NodeZ']);
    const issues = checkInheritanceHierarchy(classes, knownClassNames);

    expect(issues.some(i => i.title === 'Circular Inheritance Chain')).toBe(
      true
    );
  });

  it('permits valid linear inheritance without circular errors', () => {
    const classes: ClassSpec[] = [
      {
        id: 'cls-root',
        name: 'RootEntity',
        kind: 'class',
        properties: [],
        methods: [],
      },
      {
        id: 'cls-mid',
        name: 'MiddleEntity',
        kind: 'class',
        properties: [],
        superClass: 'RootEntity',
        methods: [],
      },
      {
        id: 'cls-leaf',
        name: 'LeafEntity',
        kind: 'class',
        properties: [],
        superClass: 'MiddleEntity',
        methods: [],
      },
    ];

    const knownClassNames = new Set([
      'RootEntity',
      'MiddleEntity',
      'LeafEntity',
    ]);
    const issues = checkInheritanceHierarchy(classes, knownClassNames);

    expect(issues).toEqual([]);
  });
});
