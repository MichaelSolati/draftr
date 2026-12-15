import {beforeEach, describe, expect, it} from 'vitest';

import {useProjectStore} from './useProjectStore';

describe('useProjectStore', () => {
  beforeEach(() => {
    useProjectStore.setState({
      nodePositions: {},
      selectedEntityId: null,
      isEditorMinimized: false,
    });
  });

  it('initializes with default project and parsed entities', () => {
    const state = useProjectStore.getState();
    expect(state.project).toBeDefined();
    expect(state.project.classes.length).toBeGreaterThan(0);
    expect(state.diagnostics).toBeDefined();
  });

  it('updates text and recomputes parsed classes and connections', () => {
    const store = useProjectStore.getState();
    const newText = 'class CustomService\n  public execute(): void\n';
    store.setText(newText);

    const updated = useProjectStore.getState();
    expect(updated.project.rawOutlineText).toBe(newText);
    expect(updated.project.classes.length).toBe(1);
    expect(updated.project.classes[0].name).toBe('CustomService');
  });

  it('inserts snippets', () => {
    const store = useProjectStore.getState();
    store.setText('class InitialService\n');
    store.insertSnippet('class InsertedService\n');

    const updated = useProjectStore.getState();
    expect(updated.project.rawOutlineText).toContain('InsertedService');
    expect(updated.project.classes.length).toBe(2);
  });

  it('updates entity text cleanly', () => {
    const store = useProjectStore.getState();
    store.setText(
      'class TargetService\n  public oldMethod(): void\n\nui OtherView\n'
    );
    store.updateEntityText(
      'TargetService',
      'class TargetService\n  public newMethod(): void\n'
    );

    const updated = useProjectStore.getState();
    expect(updated.project.rawOutlineText).toContain('newMethod()');
    expect(updated.project.rawOutlineText).not.toContain('oldMethod()');
  });

  it('connects member-level wire calls', () => {
    const store = useProjectStore.getState();
    store.setText(
      'class ServiceA\n  public doWork(): void\n\nclass ServiceB\n  public execute(): void\n'
    );
    store.connectWire('ServiceA', 'doWork', 'ServiceB', 'execute');

    const updated = useProjectStore.getState();
    expect(updated.project.rawOutlineText).toContain('call ServiceB.execute()');
  });

  it('connects a UI wire to a class method', () => {
    const store = useProjectStore.getState();
    store.setText('class ServiceA\n  run(): void\n\nui ViewA\n');
    store.connectWire('ViewA', null, 'ServiceA', 'run');

    expect(useProjectStore.getState().project.rawOutlineText).toContain(
      'call ServiceA.run()'
    );
  });

  it('connects a node-level wire to a function with ::', () => {
    const store = useProjectStore.getState();
    store.setText('function helper(): void\n\nclass ServiceA\n');
    store.connectWire('ServiceA', null, 'helper', null);

    expect(useProjectStore.getState().project.rawOutlineText).toContain(
      'call ::helper'
    );
  });

  it('adds a node-level call inside its own block, before the blank line', () => {
    const store = useProjectStore.getState();
    store.setText(
      'ui ViewA\n  render ViewB\n\napi /x\n  GET /y\n\nclass ServiceA\n  run(): void\n'
    );
    store.connectWire('ViewA', null, 'ServiceA', 'run');

    expect(useProjectStore.getState().project.rawOutlineText).toBe(
      'ui ViewA\n  render ViewB\n  call ServiceA.run()\n\napi /x\n  GET /y\n\nclass ServiceA\n  run(): void\n'
    );
  });

  it('writes no call for a wire to a class without a method', () => {
    const store = useProjectStore.getState();
    store.setText('class ServiceA\n\nclass ServiceB\n');
    store.connectWire('ServiceA', null, 'ServiceB', null);

    expect(useProjectStore.getState().project.rawOutlineText).not.toContain(
      'call'
    );
  });

  it('updates node positions and preserves them', () => {
    const store = useProjectStore.getState();
    store.setText('class CustomService\n  public execute(): void\n');
    store.setNodePosition('entity-CustomService', {x: 150, y: 350});

    const updated = useProjectStore.getState();
    expect(updated.nodePositions['entity-CustomService']).toEqual({
      x: 150,
      y: 350,
    });
    expect(
      updated.project.classes.find(c => c.id === 'entity-CustomService')
        ?.position
    ).toEqual({x: 150, y: 350});
  });

  it('auto-layouts nodes into ordered positions', () => {
    const store = useProjectStore.getState();
    const nodes = [
      {id: 'a', position: {x: 0, y: 0}, data: {}},
      {id: 'b', position: {x: 0, y: 0}, data: {}},
    ];
    const edges = [{id: 'e', source: 'a', target: 'b'}];

    const positions = store.autoLayout(nodes, edges, 'TB');
    expect(positions['a']).toBeDefined();
    expect(positions['b']).toBeDefined();
    expect(positions['b'].y).toBeGreaterThan(positions['a'].y);
  });

  it('toggles UI modals and selection correctly', () => {
    const store = useProjectStore.getState();
    store.setSelectedEntityId('entity-1');
    expect(useProjectStore.getState().selectedEntityId).toBe('entity-1');

    store.setIsEditorMinimized(true);
    expect(useProjectStore.getState().isEditorMinimized).toBe(true);
    store.setIsEditorMinimized(prev => !prev);
    expect(useProjectStore.getState().isEditorMinimized).toBe(false);

    store.setIsSyntaxDocsOpen(true);
    expect(useProjectStore.getState().isSyntaxDocsOpen).toBe(true);
    store.setIsSyntaxDocsOpen(prev => !prev);

    store.setIsPaletteOpen(true);
    expect(useProjectStore.getState().isPaletteOpen).toBe(true);
    store.setIsPaletteOpen(prev => !prev);

    store.setIsExportOpen(true);
    expect(useProjectStore.getState().isExportOpen).toBe(true);
    store.setIsExportOpen(prev => !prev);

    store.setIsAgentHandoffOpen(true);
    expect(useProjectStore.getState().isAgentHandoffOpen).toBe(true);
    store.setIsAgentHandoffOpen(prev => !prev);

    store.setIsProjectOpen(true);
    expect(useProjectStore.getState().isProjectOpen).toBe(true);
    store.setIsProjectOpen(prev => !prev);
  });

  it('loads project and handles both fallback and existing saved project', async () => {
    const store = useProjectStore.getState();
    await store.loadProject('non-existent-proj');
    expect(useProjectStore.getState().isLoading).toBe(false);
    expect(useProjectStore.getState().project.id).toBe('non-existent-proj');

    // Loading again hits the existing project branch in IndexedDB
    await store.loadProject('non-existent-proj');
    expect(useProjectStore.getState().isLoading).toBe(false);
    expect(useProjectStore.getState().project.id).toBe('non-existent-proj');
  });

  it('keeps standalone functions in the project model', () => {
    useProjectStore.getState().setText('function helper(): void\n');
    expect(useProjectStore.getState().project.functions?.[0].name).toBe(
      'helper'
    );
  });

  it('replaces the outline and clears saved node positions', () => {
    const store = useProjectStore.getState();
    store.setNodePosition('entity-Old', {x: 5, y: 5});
    store.replaceText('class Fresh\n');

    const updated = useProjectStore.getState();
    expect(updated.project.classes.map(c => c.name)).toEqual(['Fresh']);
    expect(updated.nodePositions).toEqual({});
  });
});
