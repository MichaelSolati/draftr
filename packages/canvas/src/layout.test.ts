import {type Edge, type Node} from '@xyflow/react';
import {describe, expect, it} from 'vitest';

import {computeAutoLayout} from './layout';

function createSampleGraph(): {nodes: Node[]; edges: Edge[]} {
  return {
    nodes: [
      {id: 'node-1', position: {x: 0, y: 0}, data: {}},
      {id: 'node-2', position: {x: 0, y: 0}, data: {}},
    ],
    edges: [{id: 'e1-2', source: 'node-1', target: 'node-2'}],
  };
}

describe('computeAutoLayout', () => {
  it('computes hierarchical positions for nodes with edges', () => {
    const {nodes, edges} = createSampleGraph();
    const positions = computeAutoLayout(nodes, edges, {direction: 'TB'});

    expect(positions['node-1']).toBeDefined();
    expect(positions['node-2']).toBeDefined();
    expect(positions['node-2'].y).toBeGreaterThan(positions['node-1'].y);
  });

  it('supports Left-to-Right layout direction', () => {
    const {nodes, edges} = createSampleGraph();
    const positions = computeAutoLayout(nodes, edges, {direction: 'LR'});

    expect(positions['node-1']).toBeDefined();
    expect(positions['node-2']).toBeDefined();
    expect(positions['node-2'].x).toBeGreaterThan(positions['node-1'].x);
  });

  it('skips nested sub-flow children and respects parent container styles', () => {
    const nodes: Node[] = [
      {
        id: 'ui-LoginForm',
        position: {x: 0, y: 0},
        style: {width: 280, height: 220},
        data: {},
      },
      {
        id: 'ui-FormFields',
        parentId: 'ui-LoginForm',
        extent: 'parent',
        position: {x: 16, y: 56},
        data: {},
      },
      {
        id: 'entity-AuthService',
        position: {x: 0, y: 0},
        data: {},
      },
    ];
    const edges: Edge[] = [
      {
        id: 'e-child-bind',
        source: 'ui-FormFields',
        target: 'entity-AuthService',
      },
    ];

    const positions = computeAutoLayout(nodes, edges, {direction: 'TB'});

    expect(positions['ui-LoginForm']).toBeDefined();
    expect(positions['entity-AuthService']).toBeDefined();
    expect(positions['ui-FormFields']).toBeUndefined();
    expect(positions['entity-AuthService'].y).toBeGreaterThan(
      positions['ui-LoginForm'].y + 220
    );
  });
});
