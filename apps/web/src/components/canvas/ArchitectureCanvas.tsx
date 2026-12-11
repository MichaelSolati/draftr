import '@xyflow/react/dist/style.css';

import {type ArchitectureProject, type DomainType} from '@draftr/core';
import {
  Background,
  type Connection,
  Controls,
  MiniMap,
  type Node,
  type OnConnect,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react';
import {Focus, Maximize2, Sparkles} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useState} from 'react';

import {EntityInsertMenu} from '../shared/EntityInsertMenu';
import {useTheme} from '../theme/ThemeProvider';
import {ALL_DOMAINS, buildCanvasEdges, buildCanvasNodes} from './canvasHelpers';
import {computeAutoLayout, type LayoutDirection} from './layout';
import {ApiNode} from './nodes/ApiNode';
import {ClassNode} from './nodes/ClassNode';
import {EventNode} from './nodes/EventNode';
import {StateNode} from './nodes/StateNode';
import {TableNode} from './nodes/TableNode';
import {UINode} from './nodes/UINode';

const nodeTypes = {
  classNode: ClassNode,
  uiNode: UINode,
  tableNode: TableNode,
  apiNode: ApiNode,
  eventNode: EventNode,
  stateNode: StateNode,
};

const DOMAIN_FILTERS: ReadonlyArray<{key: DomainType | 'all'; label: string}> =
  [
    {key: 'all', label: 'All'},
    {key: 'logic', label: 'Logic'},
    {key: 'ui', label: 'UI'},
    {key: 'database', label: 'Database'},
    {key: 'api', label: 'API'},
    {key: 'event', label: 'Events'},
    {key: 'state', label: 'State'},
  ];

const MINIMAP_COLORS: Record<string, string> = {
  uiNode: '#38bdf8',
  tableNode: '#34d399',
  apiNode: '#fbbf24',
  eventNode: '#a78bfa',
  stateNode: '#22d3ee',
};

export interface ArchitectureCanvasProps {
  project: ArchitectureProject;
  onConnectWire: (
    sourceEntity: string,
    sourceMember: string | null,
    targetEntity: string,
    targetMember: string | null
  ) => void;
  onNodeDragStop?: (id: string, position: {x: number; y: number}) => void;
  onAutoLayout?: (positions: Record<string, {x: number; y: number}>) => void;
  onSelectEntity?: (entityId: string | null) => void;
  onUpdateEntityText?: (entityName: string, newSnippet: string) => void;
  onInsertSnippet?: (snippet: string) => void;
  selectedEntityId?: string | null;
  fitViewTrigger?: number;
}

interface ContextMenuState {
  x: number;
  y: number;
  flowX?: number;
  flowY?: number;
}

const InnerCanvas: React.FC<ArchitectureCanvasProps> = ({
  project,
  onConnectWire,
  onNodeDragStop,
  onAutoLayout,
  onSelectEntity,
  onUpdateEntityText,
  onInsertSnippet,
  selectedEntityId,
  fitViewTrigger = 0,
}) => {
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [activeFilters, setActiveFilters] = useState<Set<DomainType>>(
    () => new Set<DomainType>(ALL_DOMAINS)
  );
  const [isAllSelected, setIsAllSelected] = useState(true);
  const {fitView, setCenter, screenToFlowPosition} = useReactFlow();
  const {resolvedTheme} = useTheme();

  const isDomainVisible = useCallback(
    (domain: DomainType) => isAllSelected || activeFilters.has(domain),
    [isAllSelected, activeFilters]
  );

  const computedNodes = useMemo(
    () =>
      buildCanvasNodes(project, {
        isDomainVisible,
        selectedEntityId,
        onSelectEntity,
        onUpdateEntityText,
      }),
    [
      project,
      isDomainVisible,
      selectedEntityId,
      onSelectEntity,
      onUpdateEntityText,
    ]
  );

  const computedEdges = useMemo(() => {
    const visibleNodeIds = new Set(computedNodes.map(n => n.id));
    return buildCanvasEdges(project, visibleNodeIds);
  }, [project, computedNodes]);

  const [nodes, setNodes, onNodesChange] = useNodesState(computedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(computedEdges);

  useEffect(() => {
    setNodes(computedNodes);
  }, [computedNodes, setNodes]);

  useEffect(() => {
    setEdges(computedEdges);
  }, [computedEdges, setEdges]);

  const handleConnect: OnConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;

      const sourceNode = nodes.find(n => n.id === connection.source);
      const targetNode = nodes.find(n => n.id === connection.target);

      if (sourceNode && targetNode) {
        const sourceName = sourceNode.id.replace(
          /^(entity-|ui-|table-|api-|event-|state-)/,
          ''
        );
        const targetName = targetNode.id.replace(
          /^(entity-|ui-|table-|api-|event-|state-)/,
          ''
        );
        onConnectWire(
          sourceName,
          connection.sourceHandle || null,
          targetName,
          connection.targetHandle || null
        );
      }
    },
    [nodes, onConnectWire]
  );

  const handleCenterContent = useCallback(() => {
    fitView({padding: 0.2, duration: 800});
  }, [fitView]);

  useEffect(() => {
    if (fitViewTrigger > 0) {
      fitView({padding: 0.2, duration: 800});
    }
  }, [fitViewTrigger, fitView]);

  const handleCenterSelected = useCallback(() => {
    if (!selectedEntityId) {
      fitView({padding: 0.2, duration: 800});
      return;
    }
    const node = nodes.find(n => n.id === selectedEntityId);
    if (node) {
      let absX = node.position.x;
      let absY = node.position.y;
      let parentId = node.parentId;
      const visited = new Set<string>([node.id]);
      while (parentId && !visited.has(parentId)) {
        visited.add(parentId);
        const parent: Node | undefined = nodes.find(n => n.id === parentId);
        if (!parent) break;
        absX += parent.position.x;
        absY += parent.position.y;
        parentId = parent.parentId;
      }
      setCenter(absX + 120, absY + 100, {
        zoom: 1.1,
        duration: 800,
      });
    }
  }, [selectedEntityId, nodes, setCenter, fitView]);

  const handleAutoLayout = useCallback(
    (direction: LayoutDirection = 'TB') => {
      const measuredById = new Map(nodes.map(n => [n.id, n.measured]));
      const allNodes = buildCanvasNodes(project, {
        isDomainVisible: () => true,
      }).map(n => ({
        ...n,
        measured: measuredById.get(n.id),
      }));
      const allEdges = buildCanvasEdges(
        project,
        new Set(allNodes.map(n => n.id))
      );
      const layouted = computeAutoLayout(allNodes, allEdges, {direction});
      onAutoLayout?.(layouted);
      setTimeout(() => {
        fitView({padding: 0.2, duration: 600});
      }, 50);
    },
    [nodes, project, onAutoLayout, fitView]
  );

  const handleToggleFilter = (key: DomainType | 'all') => {
    if (key === 'all') {
      setIsAllSelected(true);
      setActiveFilters(new Set<DomainType>(ALL_DOMAINS));
      return;
    }

    if (isAllSelected) {
      setIsAllSelected(false);
      setActiveFilters(new Set<DomainType>([key]));
      return;
    }

    const next = new Set<DomainType>(activeFilters);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }

    if (next.size === 0 || next.size === ALL_DOMAINS.length) {
      setIsAllSelected(true);
      setActiveFilters(new Set<DomainType>(ALL_DOMAINS));
    } else {
      setIsAllSelected(false);
      setActiveFilters(next);
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-background select-none">
      <div className="shrink-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/90 backdrop-blur-md px-3 py-2">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-background/60 p-1">
          {DOMAIN_FILTERS.map(f => {
            const isSelected =
              f.key === 'all'
                ? isAllSelected
                : !isAllSelected && activeFilters.has(f.key);
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => handleToggleFilter(f.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-background/60 p-1">
          <button
            type="button"
            onClick={() => handleAutoLayout('TB')}
            title="Auto-organize layout (Hierarchical)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md text-foreground hover:bg-accent transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>Auto Layout</span>
          </button>
          <button
            type="button"
            onClick={handleCenterContent}
            title="Center to Content"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md text-foreground hover:bg-accent transition-colors"
          >
            <Maximize2 className="h-3.5 w-3.5 text-primary" />
            <span>Center to Content</span>
          </button>
          {selectedEntityId && (
            <button
              type="button"
              onClick={handleCenterSelected}
              title="Focus Selected Entity"
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
            >
              <Focus className="h-3.5 w-3.5" />
              <span>Focus</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative flex-1 min-h-0">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          colorMode={resolvedTheme}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={handleConnect}
          onNodeClick={(_, node) => {
            setContextMenu(null);
            onSelectEntity?.(node.id);
          }}
          onPaneClick={() => {
            setContextMenu(null);
            onSelectEntity?.(null);
          }}
          onPaneContextMenu={e => {
            e.preventDefault();
            const flowPos = screenToFlowPosition({
              x: e.clientX,
              y: e.clientY,
            });
            setContextMenu({
              x: e.clientX,
              y: e.clientY,
              flowX: Math.round(flowPos.x),
              flowY: Math.round(flowPos.y),
            });
          }}
          onNodeDragStop={(_, node) => {
            onNodeDragStop?.(node.id, node.position);
          }}
          fitView
          fitViewOptions={{padding: 0.2, duration: 600}}
          className="bg-dot-pattern"
        >
          <Background gap={16} size={1} />
          <Controls className="!bg-card !border-border !fill-foreground [&>button]:!border-border [&>button]:!bg-card [&>button]:!text-foreground hover:[&>button]:!bg-accent" />
          <MiniMap
            className="!bg-card !border !border-border !rounded-lg overflow-hidden"
            nodeColor={n => MINIMAP_COLORS[n.type || ''] || '#a855f7'}
            maskColor="rgba(0, 0, 0, 0.4)"
          />
        </ReactFlow>
      </div>

      {contextMenu && (
        <div
          style={{
            top: Math.min(contextMenu.y, window.innerHeight - 260),
            left: Math.min(contextMenu.x, window.innerWidth - 220),
          }}
          className="fixed z-50 min-w-[200px] rounded-lg border border-border bg-popover/95 backdrop-blur-md p-1.5 shadow-xl text-popover-foreground text-xs animate-in fade-in zoom-in-95 duration-100"
          onClick={e => e.stopPropagation()}
        >
          <EntityInsertMenu
            onInsert={snippet => {
              onInsertSnippet?.(snippet);
              setContextMenu(null);
            }}
          />
        </div>
      )}
    </div>
  );
};

/** Interactive XYFlow architecture canvas with domain filters, auto-layout, and entity insertion. */
export const ArchitectureCanvas: React.FC<ArchitectureCanvasProps> = props => {
  return (
    <ReactFlowProvider>
      <InnerCanvas {...props} />
    </ReactFlowProvider>
  );
};
