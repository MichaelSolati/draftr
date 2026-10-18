import {describe, expect, it} from 'vitest';

import type {ClassSpec} from '../types';
import {detectCircularDependencies} from './cycles';

const createNodeClass = (name: string, target?: string): ClassSpec => ({
  id: `cls-${name.toLowerCase()}`,
  name,
  kind: 'class',
  properties: [],
  methods: target
    ? [
        {
          name: 'invoke',
          returnType: 'void',
          visibility: 'public',
          parameters: [],
          calls: [{targetClass: target, targetMethod: 'run'}],
        },
      ]
    : [],
});

describe('detectCircularDependencies', () => {
  it('detects two-node cycles between classes', () => {
    const classes: ClassSpec[] = [
      createNodeClass('ServiceA', 'ServiceB'),
      createNodeClass('ServiceB', 'ServiceA'),
    ];

    const knownClassNames = new Set(['ServiceA', 'ServiceB']);
    const issues = detectCircularDependencies(classes, knownClassNames);

    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0].title).toBe('Circular Dependency Detected');
    expect(issues[0].description).toContain('ServiceA ➔ ServiceB ➔ ServiceA');
  });

  it('detects multi-node circular call chains', () => {
    const classes: ClassSpec[] = [
      createNodeClass('Alpha', 'Beta'),
      createNodeClass('Beta', 'Gamma'),
      createNodeClass('Gamma', 'Alpha'),
    ];

    const knownClassNames = new Set(['Alpha', 'Beta', 'Gamma']);
    const issues = detectCircularDependencies(classes, knownClassNames);

    expect(issues.some(i => i.title === 'Circular Dependency Detected')).toBe(
      true
    );
  });

  it('permits linear call chains without circular warnings', () => {
    const classes: ClassSpec[] = [
      createNodeClass('First', 'Second'),
      createNodeClass('Second', 'Third'),
      createNodeClass('Third'),
    ];

    const knownClassNames = new Set(['First', 'Second', 'Third']);
    const issues = detectCircularDependencies(classes, knownClassNames);

    expect(issues).toEqual([]);
  });
});
