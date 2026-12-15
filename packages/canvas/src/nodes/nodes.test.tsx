import {
  type ApiRouteSpec,
  type ArchitectureProject,
  type ClassSpec,
  type EventSpec,
  type FunctionSpec,
  type StateSpec,
  type TableSpec,
  type UIComponentSpec,
} from '@draftr/core';
import {fireEvent, render, screen} from '@testing-library/react';
import {type NodeProps, ReactFlowProvider} from '@xyflow/react';
import React from 'react';
import {describe, expect, it, vi} from 'vitest';

import {ApiNode} from './ApiNode';
import {buildFallbackClassSnippet, ClassNode} from './ClassNode';
import {EventNode} from './EventNode';
import {FunctionNode} from './FunctionNode';
import {StateNode} from './StateNode';
import {TableNode} from './TableNode';
import {UINode} from './UINode';

function createNodeProps(
  id: string,
  type: string,
  data: Record<string, unknown>
): NodeProps {
  return {
    id,
    type,
    data,
    selected: false,
    dragging: false,
    draggable: true,
    selectable: true,
    deletable: true,
    isConnectable: true,
    zIndex: 0,
    positionAbsoluteX: 0,
    positionAbsoluteY: 0,
  };
}

function renderWithProviders(ui: React.ReactElement) {
  return render(<ReactFlowProvider>{ui}</ReactFlowProvider>);
}

describe('Custom XYFlow node components', () => {
  describe('ApiNode', () => {
    it('renders all HTTP method badges and empty state', () => {
      const route: ApiRouteSpec = {
        id: 'api-v1',
        path: '/api/v1/users',
        endpoints: [
          {method: 'GET', name: '/list', responseType: 'User[]'},
          {method: 'POST', name: '/create', responseType: 'User'},
          {method: 'PUT', name: '/replace'},
          {method: 'PATCH', name: '/update'},
          {method: 'DELETE', name: '/remove', responseType: 'void'},
        ],
      };

      const {rerender} = renderWithProviders(
        <ApiNode
          {...createNodeProps(
            route.id,
            'apiNode',
            route as unknown as Record<string, unknown>
          )}
        />
      );

      expect(screen.getByText('/api/v1/users')).toBeDefined();
      expect(screen.getByText('GET')).toBeDefined();
      expect(screen.getByText('POST')).toBeDefined();
      expect(screen.getByText('PUT')).toBeDefined();
      expect(screen.getByText('PATCH')).toBeDefined();
      expect(screen.getByText('DELETE')).toBeDefined();
      expect(screen.getByText('User[]')).toBeDefined();

      const emptyRoute: ApiRouteSpec = {
        id: 'api-empty',
        path: '/api/empty',
        endpoints: [],
      };
      rerender(
        <ReactFlowProvider>
          <ApiNode
            {...createNodeProps(
              emptyRoute.id,
              'apiNode',
              emptyRoute as unknown as Record<string, unknown>
            )}
          />
        </ReactFlowProvider>
      );
      expect(screen.getByText('No endpoints')).toBeDefined();
    });
  });

  describe('TableNode', () => {
    it('renders PK, FK, and UQ column badges and empty state', () => {
      const table: TableSpec = {
        id: 'table-Users',
        name: 'Users',
        columns: [
          {name: 'id', type: 'uuid', isPrimary: true},
          {name: 'org_id', type: 'uuid', isForeignKey: true},
          {name: 'email', type: 'string', isUnique: true},
        ],
      };

      const {rerender} = renderWithProviders(
        <TableNode
          {...createNodeProps(
            table.id,
            'tableNode',
            table as unknown as Record<string, unknown>
          )}
        />
      );

      expect(screen.getByText('Users')).toBeDefined();
      expect(screen.getByText('PK')).toBeDefined();
      expect(screen.getByText('FK')).toBeDefined();
      expect(screen.getByText('UQ')).toBeDefined();

      const emptyTable: TableSpec = {
        id: 'table-Empty',
        name: 'Empty',
        columns: [],
      };
      rerender(
        <ReactFlowProvider>
          <TableNode
            {...createNodeProps(
              emptyTable.id,
              'tableNode',
              emptyTable as unknown as Record<string, unknown>
            )}
          />
        </ReactFlowProvider>
      );
      expect(screen.getByText('No columns')).toBeDefined();
    });
  });

  describe('UINode', () => {
    it('renders parent relationship and bound services', () => {
      const spec: UIComponentSpec = {
        id: 'ui-LoginForm',
        name: 'LoginForm',
        parentId: 'ui-AppShell',
        children: [],
        boundLogicEntities: ['AuthService', 'SessionStore'],
      };

      renderWithProviders(
        <UINode
          {...createNodeProps(
            spec.id,
            'uiNode',
            spec as unknown as Record<string, unknown>
          )}
        />
      );

      expect(screen.getByText('LoginForm')).toBeDefined();
      expect(screen.getByText('AppShell')).toBeDefined();
      expect(screen.getByText('AuthService')).toBeDefined();
      expect(screen.getByText('SessionStore')).toBeDefined();
    });

    it('renders container sizing and hides parent label when physically nested', () => {
      const containerSpec = {
        id: 'ui-LoginForm',
        name: 'LoginForm',
        children: ['ui-FormFields'],
        boundLogicEntities: [],
        isContainer: true,
      };

      const {container, rerender} = renderWithProviders(
        <UINode
          {...createNodeProps(
            containerSpec.id,
            'uiNode',
            containerSpec as unknown as Record<string, unknown>
          )}
        />
      );

      expect(container.firstElementChild?.className).toContain('h-full w-full');

      const nestedSpec = {
        id: 'ui-FormFields',
        name: 'FormFields',
        parentId: 'ui-LoginForm',
        children: [],
        boundLogicEntities: [],
        isNested: true,
      };
      rerender(
        <ReactFlowProvider>
          <UINode
            {...createNodeProps(
              nestedSpec.id,
              'uiNode',
              nestedSpec as unknown as Record<string, unknown>
            )}
          />
        </ReactFlowProvider>
      );

      expect(screen.getByText('FormFields')).toBeDefined();
      expect(screen.queryByText('Child of:')).toBeNull();
    });
  });

  describe('EventNode', () => {
    it('renders payload type and empty payload state', () => {
      const spec: EventSpec = {
        id: 'event-UserCreated',
        name: 'UserCreated',
        payloadType: 'UserPayload',
        targets: [],
      };

      const {rerender} = renderWithProviders(
        <EventNode
          {...createNodeProps(
            spec.id,
            'eventNode',
            spec as unknown as Record<string, unknown>
          )}
        />
      );

      expect(screen.getByText('UserCreated')).toBeDefined();
      expect(screen.getByText('UserPayload')).toBeDefined();

      const noPayload: EventSpec = {
        id: 'event-Ping',
        name: 'Ping',
        targets: [],
      };
      rerender(
        <ReactFlowProvider>
          <EventNode
            {...createNodeProps(
              noPayload.id,
              'eventNode',
              noPayload as unknown as Record<string, unknown>
            )}
          />
        </ReactFlowProvider>
      );
      expect(screen.getByText('No payload')).toBeDefined();
    });
  });

  describe('FunctionNode', () => {
    it('renders the signature and handles', () => {
      const spec: FunctionSpec = {
        id: 'func-parse',
        name: 'parse',
        visibility: 'public',
        parameters: [{name: 'text', type: 'string'}],
        returnType: 'Ast',
      };

      const {container} = renderWithProviders(
        <FunctionNode
          {...createNodeProps(
            spec.id,
            'functionNode',
            spec as unknown as Record<string, unknown>
          )}
        />
      );

      expect(screen.getByText('parse')).toBeDefined();
      expect(screen.getByText('Function')).toBeDefined();
      expect(container.textContent).toContain('(text: string)');
      expect(container.textContent).toContain(': Ast');
      expect(container.querySelectorAll('.react-flow__handle').length).toBe(2);
    });
  });

  describe('StateNode', () => {
    it('renders state fields, handles, and empty state', () => {
      const spec: StateSpec = {
        id: 'state-AuthState',
        name: 'AuthState',
        fields: [
          {name: 'token', type: 'string'},
          {name: 'isReady', type: 'boolean'},
        ],
      };

      const {container, rerender} = renderWithProviders(
        <StateNode
          {...createNodeProps(
            spec.id,
            'stateNode',
            spec as unknown as Record<string, unknown>
          )}
        />
      );

      expect(screen.getByText('AuthState')).toBeDefined();
      expect(screen.getByText('token')).toBeDefined();
      expect(screen.getByText('boolean')).toBeDefined();
      expect(container.querySelectorAll('.react-flow__handle').length).toBe(2);

      const emptySpec: StateSpec = {
        id: 'state-Empty',
        name: 'EmptyState',
        fields: [],
      };
      rerender(
        <ReactFlowProvider>
          <StateNode
            {...createNodeProps(
              emptySpec.id,
              'stateNode',
              emptySpec as unknown as Record<string, unknown>
            )}
          />
        </ReactFlowProvider>
      );
      expect(screen.getByText('No fields')).toBeDefined();
    });
  });

  describe('ClassNode', () => {
    const classSpec: ClassSpec = {
      id: 'entity-AuthService',
      name: 'AuthService',
      kind: 'abstract',
      superClass: 'BaseService',
      interfaces: ['Authenticable'],
      properties: [
        {name: 'secret', visibility: 'private', type: 'string'},
        {name: 'retries', visibility: 'protected', type: 'number'},
        {name: 'ready', visibility: 'public', type: 'boolean'},
      ],
      methods: [
        {
          name: 'login',
          visibility: 'public',
          parameters: [],
          returnType: 'Session',
          calls: [{targetClass: 'UserRepo', targetMethod: 'findByEmail'}],
        },
        {
          name: 'hash',
          visibility: 'private',
          parameters: [],
          returnType: 'string',
        },
      ],
    };

    const mockProject: ArchitectureProject = {
      id: 'p1',
      name: 'Demo',
      rawOutlineText: '',
      classes: [classSpec],
      uiComponents: [],
      connections: [],
      createdAt: 0,
      updatedAt: 0,
    };

    it('builds fallback snippet for class, abstract class, and interface', () => {
      const abstractSnippet = buildFallbackClassSnippet(classSpec);
      expect(abstractSnippet).toContain(
        'abstract class AuthService extends BaseService implements Authenticable'
      );
      expect(abstractSnippet).toContain('private secret: string');
      expect(abstractSnippet).toContain('protected retries: number');
      expect(abstractSnippet).toContain(
        'public login(): Session -> UserRepo.findByEmail'
      );

      const ifaceSnippet = buildFallbackClassSnippet({
        ...classSpec,
        kind: 'interface',
        superClass: undefined,
        interfaces: [],
        properties: [],
        methods: [],
      });
      expect(ifaceSnippet).toBe('interface AuthService');
    });

    it('hides inline edit affordances in read-only mode', () => {
      renderWithProviders(
        <ClassNode
          {...createNodeProps('entity-AuthService', 'classNode', {
            ...classSpec,
            project: mockProject,
          })}
        />
      );

      expect(
        screen.queryByTitle('Edit outline text for this class')
      ).toBeNull();
      fireEvent.doubleClick(screen.getByText('AuthService'));
      expect(
        screen.queryByText('Ctrl+Enter to save, Esc to cancel')
      ).toBeNull();
    });

    it('filters members, toggles collapsible sections, and edits inline', () => {
      const onUpdateText = vi.fn();
      const onSelectEntity = vi.fn();

      renderWithProviders(
        <ClassNode
          {...createNodeProps('entity-AuthService', 'classNode', {
            ...classSpec,
            project: mockProject,
            onUpdateText,
            onSelectEntity,
            renderInlineEditor: ({
              value,
              onChange,
            }: {
              value: string;
              onChange: (v: string) => void;
            }) => (
              <textarea
                aria-label="inline-class-editor"
                value={value}
                onChange={e => onChange(e.target.value)}
              />
            ),
          })}
        />
      );

      expect(screen.getByText('AuthService')).toBeDefined();
      expect(screen.getAllByText('BaseService').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Authenticable').length).toBeGreaterThan(0);

      const filterInput = screen.getByPlaceholderText('Filter members...');
      fireEvent.change(filterInput, {target: {value: 'zzz'}});
      expect(screen.getByText('No matching properties')).toBeDefined();
      expect(screen.getByText('No matching methods')).toBeDefined();

      fireEvent.change(filterInput, {target: {value: ''}});
      fireEvent.click(screen.getByText('Properties (3/3)'));
      expect(screen.queryByText('secret')).toBeNull();
      fireEvent.click(screen.getByText('Properties (3/3)'));
      expect(screen.getByText('secret')).toBeDefined();

      fireEvent.click(screen.getByText('Methods (2/2)'));
      expect(screen.queryByText('login')).toBeNull();

      fireEvent.click(screen.getByTitle('Edit outline text for this class'));
      expect(
        screen.getByText('Ctrl+Enter to save, Esc to cancel')
      ).toBeDefined();
      fireEvent.click(screen.getByText('Cancel'));
      expect(
        screen.queryByText('Ctrl+Enter to save, Esc to cancel')
      ).toBeNull();

      fireEvent.doubleClick(screen.getByText('AuthService'));
      fireEvent.click(screen.getByText('Apply'));
      expect(onUpdateText).toHaveBeenCalledWith(
        'AuthService',
        expect.stringContaining('abstract class AuthService')
      );

      fireEvent.click(screen.getByTitle('Edit outline text for this class'));
      const editBox = screen
        .getByText('Ctrl+Enter to save, Esc to cancel')
        .closest('div')?.parentElement as HTMLElement;
      fireEvent.keyDown(editBox, {key: 'Escape'});
      expect(
        screen.queryByText('Ctrl+Enter to save, Esc to cancel')
      ).toBeNull();

      fireEvent.click(screen.getByTitle('Edit outline text for this class'));
      const editBox2 = screen
        .getByText('Ctrl+Enter to save, Esc to cancel')
        .closest('div')?.parentElement as HTMLElement;
      fireEvent.keyDown(editBox2, {key: 'Enter', ctrlKey: true});
      expect(onUpdateText).toHaveBeenCalledTimes(2);
    });
  });
});
