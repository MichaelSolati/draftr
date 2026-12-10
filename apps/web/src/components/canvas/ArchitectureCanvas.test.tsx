import {type ArchitectureProject, type ConnectionEdge} from '@draftr/core';
import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import {ThemeProvider} from '../theme/ThemeProvider';
import {ArchitectureCanvas} from './ArchitectureCanvas';
import {
  ALL_DOMAINS,
  buildCanvasEdges,
  buildCanvasNodes,
  getEdgeVisualStyle,
  resolveMemberHandle,
} from './canvasHelpers';

const sampleProject: ArchitectureProject = {
  id: 'proj-canvas-test',
  name: 'Canvas Test',
  rawOutlineText:
    'class AuthService\n  + login(): void\n    call UserRepo.save()\n',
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
      'foreignKey',
      'emits',
      'invokes',
      'query',
    ];
    const styles = types.map(type =>
      getEdgeVisualStyle({id: type, sourceId: 'a', targetId: 'b', type})
    );
    expect(styles.map(s => s.edgeLabel)).toEqual([
      'extends',
      'implements',
      'binds',
      'references',
      'emits',
      'calls',
      '',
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
});

describe('ArchitectureCanvas', () => {
  it('renders domain filters, canvas controls, and handles filter toggles', () => {
    const onAutoLayout = vi.fn();
    const onInsertSnippet = vi.fn();
    const onSelectEntity = vi.fn();

    render(
      <ThemeProvider>
        <ArchitectureCanvas
          project={sampleProject}
          onConnectWire={vi.fn()}
          onAutoLayout={onAutoLayout}
          onInsertSnippet={onInsertSnippet}
          onSelectEntity={onSelectEntity}
          selectedEntityId="entity-AuthService"
        />
      </ThemeProvider>
    );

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

    fireEvent.click(screen.getByText('Center to Content'));
    fireEvent.click(screen.getByText('Focus'));
  });

  it('opens right-click context menu on pane and inserts entity snippet', () => {
    const onInsertSnippet = vi.fn();

    const {container} = render(
      <ThemeProvider>
        <ArchitectureCanvas
          project={sampleProject}
          onConnectWire={vi.fn()}
          onInsertSnippet={onInsertSnippet}
        />
      </ThemeProvider>
    );

    const pane = container.querySelector('.react-flow__pane');
    expect(pane).not.toBeNull();

    fireEvent.contextMenu(pane as Element, {clientX: 120, clientY: 140});
    expect(screen.getByText('Insert Entity')).toBeDefined();

    fireEvent.click(screen.getByText('State Slice'));
    expect(onInsertSnippet).toHaveBeenCalledWith(
      expect.stringMatching(/\nstate State_\d{4}\n/)
    );
    expect(screen.queryByText('Insert Entity')).toBeNull();
  });
});
