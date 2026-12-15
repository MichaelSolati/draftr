import {type ArchitectureProject, type ConnectionEdge} from '@draftr/core';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {ArchitectureCanvas} from './ArchitectureCanvas';
import {
  ALL_DOMAINS,
  buildCanvasEdges,
  buildCanvasNodes,
  filterNodesByQuery,
  getEdgeVisualStyle,
  resolveMemberHandle,
} from './canvasHelpers';

const sampleProject: ArchitectureProject = {
  id: 'proj-canvas-test',
  name: 'Canvas Test',
  rawOutlineText:
    'class AuthService\n  public login(): void\n    call UserRepo.save()\n',
  classes: [
    {
      id: 'entity-AuthService',
      name: 'AuthService',
      kind: 'class',
      properties: [{name: 'config', visibility: 'private', type: 'Config'}],
      methods: [
        {
          name: 'login',
          visibility: 'public',
          parameters: [],
          returnType: 'void',
        },
      ],
    },
    {
      id: 'entity-UserRepo',
      name: 'UserRepo',
      kind: 'class',
      properties: [],
      methods: [
        {
          name: 'save',
          visibility: 'public',
          parameters: [],
          returnType: 'void',
        },
      ],
    },
  ],
  uiComponents: [
    {
      id: 'ui-LoginView',
      name: 'LoginView',
      children: [],
      boundLogicEntities: ['AuthService'],
    },
  ],
  tables: [
    {
      id: 'table-Users',
      name: 'Users',
      columns: [
        {name: 'id', type: 'uuid', isPrimary: true},
        {name: 'org_id', type: 'uuid', isForeignKey: true},
      ],
    },
  ],
  apiRoutes: [
    {
      id: 'api-auth',
      path: '/api/v1/auth',
      endpoints: [{method: 'POST', name: '/login'}],
    },
  ],
  events: [
    {
      id: 'event-UserLoggedIn',
      name: 'UserLoggedIn',
      payloadType: 'AuthEvent',
      targets: [],
    },
  ],
  states: [
    {
      id: 'state-SessionState',
      name: 'SessionState',
      fields: [{name: 'userId', type: 'string'}],
    },
  ],
  connections: [
    {
      id: 'e1',
      sourceId: 'entity-AuthService',
      sourceMember: 'login',
      targetId: 'entity-UserRepo',
      targetMember: 'save',
      type: 'invokes',
    },
    {
      id: 'e2',
      sourceId: 'ui-LoginView',
      targetId: 'entity-AuthService',
      type: 'binds',
    },
    {
      id: 'e3',
      sourceId: 'entity-AuthService',
      targetId: 'entity-UserRepo',
      type: 'inherits',
    },
    {
      id: 'e4',
      sourceId: 'entity-AuthService',
      targetId: 'entity-UserRepo',
      type: 'implements',
    },
    {
      id: 'e5',
      sourceId: 'table-Users',
      sourceMember: 'org_id',
      targetId: 'table-Users',
      targetMember: 'id',
      type: 'foreignKey',
    },
    {
      id: 'e6',
      sourceId: 'event-UserLoggedIn',
      targetId: 'entity-AuthService',
      targetMember: 'login',
      type: 'emits',
    },
  ],
  createdAt: 0,
  updatedAt: 0,
};

describe('canvasHelpers', () => {
  it('resolves valid class method, property, and table column handles', () => {
    expect(
      resolveMemberHandle(sampleProject, 'entity-AuthService', 'login')
    ).toBe('login');
    expect(
      resolveMemberHandle(sampleProject, 'entity-AuthService', 'config')
    ).toBe('config');
    expect(
      resolveMemberHandle(sampleProject, 'entity-AuthService', 'missing')
    ).toBeUndefined();
    expect(resolveMemberHandle(sampleProject, 'table-Users', 'id')).toBe('id');
    expect(
      resolveMemberHandle(sampleProject, 'table-Users', 'missing')
    ).toBeUndefined();
    expect(
      resolveMemberHandle(sampleProject, 'ui-LoginView', 'any')
    ).toBeUndefined();
    expect(
      resolveMemberHandle(sampleProject, 'entity-AuthService')
    ).toBeUndefined();
  });

  it('builds distinct visual styles for all connection edge types', () => {
    const types: ConnectionEdge['type'][] = [
      'inherits',
      'implements',
      'binds',
      'render',
      'foreignKey',
      'emits',
      'invokes',
      'query',
      'mutate',
    ];
    const styles = types.map(type =>
      getEdgeVisualStyle({id: type, sourceId: 'a', targetId: 'b', type})
    );
    expect(styles.map(s => s.edgeLabel)).toEqual([
      'extends',
      'implements',
      'binds',
      'renders',
      'references',
      'emits',
      'calls',
      'query',
      'mutate',
    ]);
  });

  it('builds nodes for all 6 domains and filters edges to visible nodes', () => {
    const allNodes = buildCanvasNodes(sampleProject, {
      isDomainVisible: () => true,
      selectedEntityId: 'entity-AuthService',
    });
    expect(allNodes).toHaveLength(7);
    expect(allNodes.find(n => n.id === 'entity-AuthService')?.selected).toBe(
      true
    );

    const visibleIds = new Set(allNodes.map(n => n.id));
    const edges = buildCanvasEdges(sampleProject, visibleIds);
    expect(edges).toHaveLength(6);
    expect(edges[0].sourceHandle).toBe('login');
    expect(edges[0].targetHandle).toBe('save');
    expect(edges[4].label).toBe('fk → id');
    expect(edges[5].label).toBe('emits → login()');

    const logicOnly = buildCanvasNodes(sampleProject, {
      isDomainVisible: d => d === 'logic',
    });
    expect(logicOnly).toHaveLength(2);
    expect(ALL_DOMAINS).toHaveLength(6);
  });

  it('builds function nodes under the logic domain and keeps their edges', () => {
    const project: ArchitectureProject = {
      ...sampleProject,
      functions: [
        {
          id: 'func-helper',
          name: 'helper',
          visibility: 'public',
          parameters: [],
          returnType: 'void',
        },
      ],
      connections: [
        {
          id: 'edge-func-helper',
          sourceId: 'func-helper',
          sourceMember: 'helper',
          targetId: 'entity-AuthService',
          targetMember: 'login',
          type: 'invokes',
        },
      ],
    };
    const logic = buildCanvasNodes(project, {
      isDomainVisible: d => d === 'logic',
    });
    const fn = logic.find(n => n.id === 'func-helper');
    expect(fn?.type).toBe('functionNode');
    expect(
      buildCanvasNodes(project, {isDomainVisible: d => d === 'ui'}).some(
        n => n.id === 'func-helper'
      )
    ).toBe(false);

    const edges = buildCanvasEdges(project, new Set(logic.map(n => n.id)));
    expect(edges).toHaveLength(1);
    expect(edges[0].sourceHandle).toBeUndefined();
    expect(edges[0].targetHandle).toBe('login');
  });

  it('deduplicates duplicate entity and edge IDs, keeping first occurrence', () => {
    const duplicateProject: ArchitectureProject = {
      ...sampleProject,
      classes: [
        sampleProject.classes[0],
        {
          id: 'entity-AuthService',
          name: 'AuthService',
          kind: 'class',
          properties: [],
          methods: [],
        },
      ],
      connections: [
        sampleProject.connections[0],
        {...sampleProject.connections[0]},
      ],
    };

    const nodes = buildCanvasNodes(duplicateProject, {
      isDomainVisible: d => d === 'logic',
    });
    expect(nodes).toHaveLength(1);
    expect((nodes[0].data as {methods: unknown[]}).methods).toHaveLength(1);

    const edges = buildCanvasEdges(
      duplicateProject,
      new Set(['entity-AuthService', 'entity-UserRepo'])
    );
    expect(edges).toHaveLength(1);
  });

  it('nests child UI components inside parent containers and wires shared renders', () => {
    const hybridProject: ArchitectureProject = {
      ...sampleProject,
      classes: [],
      tables: [],
      apiRoutes: [],
      events: [],
      states: [],
      uiComponents: [
        {
          id: 'ui-FormFields',
          name: 'FormFields',
          parentId: 'ui-LoginForm',
          position: {x: 900, y: 900},
          children: [],
          boundLogicEntities: [],
        },
        {
          id: 'ui-LoginForm',
          name: 'LoginForm',
          children: ['ui-FormFields'],
          boundLogicEntities: ['AuthService'],
        },
        {
          id: 'ui-SignupForm',
          name: 'SignupForm',
          children: [],
          boundLogicEntities: [],
        },
        {
          id: 'ui-Button',
          name: 'Button',
          children: [],
          boundLogicEntities: [],
        },
      ],
      connections: [
        {
          id: 'edge-login-renders-button',
          sourceId: 'ui-LoginForm',
          targetId: 'ui-Button',
          type: 'render',
        },
        {
          id: 'edge-signup-renders-button',
          sourceId: 'ui-SignupForm',
          targetId: 'ui-Button',
          type: 'render',
        },
      ],
    };

    const nodes = buildCanvasNodes(hybridProject, {
      isDomainVisible: d => d === 'ui',
    });
    const loginIdx = nodes.findIndex(n => n.id === 'ui-LoginForm');
    const fieldsIdx = nodes.findIndex(n => n.id === 'ui-FormFields');
    const buttonNode = nodes.find(n => n.id === 'ui-Button');

    expect(loginIdx).toBeGreaterThanOrEqual(0);
    expect(fieldsIdx).toBeGreaterThan(loginIdx);
    expect(nodes[loginIdx].style?.width).toBeGreaterThanOrEqual(240);
    expect(nodes[loginIdx].style?.height).toBeGreaterThan(100);
    expect(nodes[fieldsIdx].parentId).toBe('ui-LoginForm');
    expect(nodes[fieldsIdx].extent).toBe('parent');
    expect(nodes[fieldsIdx].position.x).toBe(16);
    expect(nodes[fieldsIdx].position.y).toBeLessThan(200);
    expect(buttonNode?.parentId).toBeUndefined();

    const edges = buildCanvasEdges(
      hybridProject,
      new Set(nodes.map(n => n.id))
    );
    expect(edges).toHaveLength(2);
    expect(edges.every(e => e.label === 'renders')).toBe(true);
  });
});

describe('filterNodesByQuery', () => {
  const nodes = buildCanvasNodes(sampleProject, {isDomainVisible: () => true});

  it('returns every node for a blank query', () => {
    expect(filterNodesByQuery(nodes, '  ')).toHaveLength(nodes.length);
  });

  it('matches entity names and member names, ignoring case', () => {
    const byName = filterNodesByQuery(nodes, 'AUTHSERVICE');
    expect(byName.map(n => n.id)).toContain('entity-AuthService');
    expect(byName.length).toBeLessThan(nodes.length);
    expect(filterNodesByQuery(nodes, 'login').map(n => n.id)).toContain(
      'entity-AuthService'
    );
    expect(filterNodesByQuery(nodes, 'zzz-no-match')).toEqual([]);
  });

  it('keeps child nodes of a match and the parent nodes of a matching child', () => {
    const tree = [
      {id: 'p', position: {x: 0, y: 0}, data: {name: 'Parent'}},
      {id: 'c', parentId: 'p', position: {x: 0, y: 0}, data: {name: 'Child'}},
      {id: 'o', position: {x: 0, y: 0}, data: {name: 'Other'}},
    ];
    expect(filterNodesByQuery(tree, 'parent').map(n => n.id)).toEqual([
      'p',
      'c',
    ]);
    expect(filterNodesByQuery(tree, 'child').map(n => n.id)).toEqual([
      'p',
      'c',
    ]);
  });
});

describe('ArchitectureCanvas', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders domain filters, themed controls, compact minimap, and layout toggle', () => {
    const onAutoLayout = vi.fn();
    const onInsertSnippet = vi.fn();
    const onSelectEntity = vi.fn();

    const {container} = render(
      <ArchitectureCanvas
        project={sampleProject}
        theme="dark"
        onConnectWire={vi.fn()}
        onAutoLayout={onAutoLayout}
        onInsertSnippet={onInsertSnippet}
        onSelectEntity={onSelectEntity}
        selectedEntityId="entity-AuthService"
      />
    );

    expect(container.querySelector('.draftr-canvas-root.dark')).not.toBeNull();
    expect(container.querySelector('.draftr-controls')).not.toBeNull();
    const miniMap = container.querySelector('.draftr-minimap');
    expect(miniMap).not.toBeNull();
    expect(miniMap?.classList.contains('draftr-minimap--active')).toBe(false);

    const allBtn = screen.getByRole('button', {name: 'All'});
    const logicBtn = screen.getByRole('button', {name: 'Logic'});
    const uiBtn = screen.getByRole('button', {name: 'UI'});
    const stateBtn = screen.getByRole('button', {name: 'State'});
    expect(stateBtn).toBeDefined();

    fireEvent.click(logicBtn);
    fireEvent.click(uiBtn);
    fireEvent.click(uiBtn);
    fireEvent.click(logicBtn);
    fireEvent.click(allBtn);

    fireEvent.click(screen.getByText('Auto Layout'));
    expect(onAutoLayout).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', {name: 'TB'}));
    expect(screen.getByRole('button', {name: 'LR'})).toBeDefined();
    expect(onAutoLayout).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByText('Center to Content'));
    fireEvent.click(screen.getByText('Focus'));
  });

  it('renders custom emptyState and supports read-only autoLayoutOnEmptyPositions', () => {
    const emptyProject: ArchitectureProject = {
      ...sampleProject,
      classes: [],
      uiComponents: [],
      tables: [],
      apiRoutes: [],
      events: [],
      states: [],
      connections: [],
    };

    const {rerender, container} = render(
      <ArchitectureCanvas
        project={emptyProject}
        theme="light"
        autoLayoutOnEmptyPositions
        emptyState={<div>No entities yet</div>}
      />
    );

    expect(screen.getByText('No entities yet')).toBeDefined();
    expect(container.querySelector('.draftr-canvas-root.dark')).toBeNull();

    rerender(
      <ArchitectureCanvas
        project={sampleProject}
        theme="light"
        autoLayoutOnEmptyPositions
        emptyState={<div>No entities yet</div>}
      />
    );

    expect(screen.queryByText('No entities yet')).toBeNull();
    fireEvent.click(screen.getByText('Auto Layout'));
  });

  it('opens right-click context menu on pane when renderContextMenu is provided', () => {
    const onInsertSnippet = vi.fn();

    const {container} = render(
      <ArchitectureCanvas
        project={sampleProject}
        onConnectWire={vi.fn()}
        onInsertSnippet={onInsertSnippet}
        renderContextMenu={onInsert => (
          <div>
            <div>Insert Entity</div>
            <button
              type="button"
              onClick={() => onInsert('\nstate State_1234\n')}
            >
              State Slice
            </button>
          </div>
        )}
      />
    );

    const pane = container.querySelector('.react-flow__pane');
    expect(pane).not.toBeNull();

    fireEvent.contextMenu(pane as Element, {clientX: 120, clientY: 140});
    expect(screen.getByText('Insert Entity')).toBeDefined();

    fireEvent.click(screen.getByText('State Slice'));
    expect(onInsertSnippet).toHaveBeenCalledWith('\nstate State_1234\n');
    expect(screen.queryByText('Insert Entity')).toBeNull();
  });

  it('filters the canvas with the search box and clears it', () => {
    render(
      <div style={{width: 800, height: 600}}>
        <ArchitectureCanvas project={sampleProject} />
      </div>
    );
    const box = screen.getByRole('textbox', {name: 'Search entities'});
    fireEvent.change(box, {target: {value: 'zzz-no-match'}});
    expect(screen.getByText(/No entities match/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', {name: 'Clear search'}));
    expect(screen.queryByText(/No entities match/)).toBeNull();
    expect((box as HTMLInputElement).value).toBe('');
  });
});
