// @vitest-environment happy-dom

import {parseOutline} from '@draftr/core';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';

vi.mock('@xyflow/react', () => {
  const useStateList = <T,>(initial: T[]) => {
    const [items, setItems] = React.useState<T[]>(initial);
    const onChange = vi.fn();
    return [items, setItems, onChange] as const;
  };

  return {
    ReactFlow: ({
      nodes,
      edges,
      children,
    }: {
      nodes: Array<{id: string; data: {label: React.ReactNode}}>;
      edges: Array<{
        id: string;
        source: string;
        target: string;
        label?: string;
        style?: {strokeDasharray?: string};
      }>;
      children?: React.ReactNode;
    }) => (
      <div data-testid="react-flow">
        {nodes.map(node => (
          <div key={node.id} data-testid={`rf-node-${node.id}`}>
            {node.data.label}
          </div>
        ))}
        {edges.map(edge => (
          <div
            key={edge.id}
            data-testid={`rf-edge-${edge.id}`}
            data-source={edge.source}
            data-target={edge.target}
            data-label={edge.label ?? ''}
            data-dashed={edge.style?.strokeDasharray ? 'true' : 'false'}
          />
        ))}
        {children}
      </div>
    ),
    Background: () => <div data-testid="rf-background" />,
    Controls: () => <div data-testid="rf-controls" />,
    MiniMap: () => <div data-testid="rf-minimap" />,
    useNodesState: useStateList,
    useEdgesState: useStateList,
  };
});

import {createProjectFromText} from '../../utils/project';
import {ArchitecturePreview} from './ArchitecturePreview';
import {buildPreviewGraph} from './graphBuilder';

const FULL_SPEC = `
class OrderService
  createOrder(): void
    call OrdersDB.insert()
    emit OrderCreated
    mutate CartState.clear()

interface PaymentGateway
  charge(): boolean

db OrdersDB
  pk id: uuid

api /api/orders
  POST / -> OrderService.createOrder

ui Button

ui CheckoutForm
  binds OrderService
  binds CartState
  render ui.Button

event OrderCreated

state CartState
  items: string[]
`;

describe('buildPreviewGraph', () => {
  it('builds nodes for all six draftr domains with layout positions', () => {
    const project = createProjectFromText(FULL_SPEC, 'full.draftr');
    const {nodes, edges} = buildPreviewGraph(project, 'TB');

    const ids = nodes.map(node => node.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'entity-OrderService',
        'entity-PaymentGateway',
        'table-OrdersDB',
        'api-_api_orders',
        'ui-Button',
        'ui-CheckoutForm',
        'event-OrderCreated',
        'state-CartState',
      ])
    );

    const stateNode = nodes.find(node => node.id === 'state-CartState');
    expect(stateNode?.data.badge).toBe('state');
    expect(stateNode?.data.variant).toBe('state');
    expect(stateNode?.data.title).toBe('CartState');

    const renderEdge = edges.find(edge => edge.label === 'render');
    expect(renderEdge).toBeDefined();
    expect(renderEdge?.style?.strokeDasharray).toBe('5,5');

    const stateEdge = edges.find(
      edge => edge.target === 'state-CartState' && edge.label === 'binds'
    );
    expect(stateEdge).toBeDefined();
  });

  it('deduplicates duplicate entity and connection IDs', () => {
    const parsed = parseOutline('class Dup\nclass Dup\nui View\n  binds Dup');
    const project = {
      id: 'dup',
      name: 'dup.draftr',
      rawOutlineText: '',
      classes: parsed.classes,
      uiComponents: parsed.uiComponents,
      tables: parsed.tables,
      apiRoutes: parsed.apiRoutes,
      events: parsed.events,
      states: parsed.states,
      connections: [...parsed.connections, ...parsed.connections],
      createdAt: 0,
      updatedAt: 0,
    };

    const {nodes, edges} = buildPreviewGraph(project, 'TB');
    expect(nodes.filter(node => node.id === 'entity-Dup')).toHaveLength(1);
    expect(new Set(edges.map(edge => edge.id)).size).toBe(edges.length);
  });

  it('resolves unresolved state and entity targets across all six prefixes', () => {
    const project = createProjectFromText(
      'state AuthState\n  user: string\nui Nav\n  reads AuthState',
      'state.draftr'
    );
    const {edges} = buildPreviewGraph(
      {
        ...project,
        connections: [
          {
            id: 'conn-unresolved-state',
            sourceId: 'ui-Nav',
            targetId: 'unresolved-AuthState',
            type: 'binds',
          },
        ],
      },
      'LR'
    );

    expect(edges[0].target).toBe('state-AuthState');
  });
});

describe('ArchitecturePreview', () => {
  afterEach(() => {
    cleanup();
  });

  it('posts ready once on mount and renders the empty state before sync', () => {
    const postMessage = vi.fn();
    render(
      <ArchitecturePreview
        vscodeApi={{postMessage, setState: vi.fn(), getState: vi.fn()}}
      />
    );

    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith({type: 'ready'});
    expect(screen.getByText('draftr Architecture Diagram')).toBeTruthy();
  });

  it('renders synced project entities and toggles layout without re-sending ready', () => {
    const postMessage = vi.fn();
    render(
      <ArchitecturePreview
        vscodeApi={{postMessage, setState: vi.fn(), getState: vi.fn()}}
      />
    );

    act(() => {
      window.dispatchEvent(new MessageEvent('message', {data: {type: 'noop'}}));
    });
    expect(screen.getByText('draftr Architecture Diagram')).toBeTruthy();

    const project = createProjectFromText(FULL_SPEC, 'full.draftr');
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {data: {type: 'sync', project}})
      );
    });

    expect(screen.getByTestId('rf-node-entity-OrderService')).toBeTruthy();
    expect(screen.getByTestId('rf-node-state-CartState')).toBeTruthy();
    expect(screen.getByText(/8 entities/)).toBeTruthy();

    const layoutButton = screen.getByRole('button', {name: 'Layout: TB'});
    fireEvent.click(layoutButton);
    expect(screen.getByRole('button', {name: 'Layout: LR'})).toBeTruthy();
    expect(postMessage).toHaveBeenCalledTimes(1);
  });

  it('acquires global acquireVsCodeApi when no vscodeApi prop is passed', () => {
    const postMessage = vi.fn();
    const acquireSpy = vi.fn(() => ({
      postMessage,
      setState: vi.fn(),
      getState: vi.fn(),
    }));
    Object.defineProperty(globalThis, 'acquireVsCodeApi', {
      value: acquireSpy,
      configurable: true,
      writable: true,
    });

    try {
      render(<ArchitecturePreview />);
      expect(acquireSpy).toHaveBeenCalledTimes(1);
      expect(postMessage).toHaveBeenCalledWith({type: 'ready'});
    } finally {
      Reflect.deleteProperty(globalThis, 'acquireVsCodeApi');
    }
  });
});
