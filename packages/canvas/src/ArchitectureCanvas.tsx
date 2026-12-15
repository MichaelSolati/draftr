import '@xyflow/react/dist/style.css';
import './canvas.css';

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
import {Focus, Maximize2, Search, Sparkles, X} from 'lucide-react';
import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  ALL_DOMAINS,
  buildCanvasEdges,
  buildCanvasNodes,
  filterNodesByQuery,
} from './canvasHelpers';
import {computeAutoLayout, type LayoutDirection} from './layout';
import {ApiNode} from './nodes/ApiNode';
import {ClassNode, type InlineClassEditorProps} from './nodes/ClassNode';
import {EventNode} from './nodes/EventNode';
import {FunctionNode} from './nodes/FunctionNode';
import {StateNode} from './nodes/StateNode';
import {TableNode} from './nodes/TableNode';
import {UINode} from './nodes/UINode';

const MINIMAP_FADE_DELAY_MS = 1200;

const nodeTypes = {
  classNode: ClassNode,
  uiNode: UINode,
  tableNode: TableNode,
  apiNode: ApiNode,
  eventNode: EventNode,
  stateNode: StateNode,
  functionNode: FunctionNode,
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
  functionNode: '#818cf8',
};

export interface ArchitectureCanvasProps {
  project: ArchitectureProject;
  theme?: 'light' | 'dark';
  onConnectWire?: (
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
  renderInlineEditor?: (props: InlineClassEditorProps) => React.ReactNode;
  renderContextMenu?: (onInsert: (snippet: string) => void) => React.ReactNode;
  selectedEntityId?: string | null;
  fitViewTrigger?: number;
  autoLayoutOnEmptyPositions?: boolean;
  emptyState?: React.ReactNode;
}

interface ContextMenuState {
  x: number;
  y: number;
  flowX?: number;
  flowY?: number;
}

const InnerCanvas: React.FC<ArchitectureCanvasProps> = ({
  project,
  theme = 'dark',
  onConnectWire,
  onNodeDragStop,
  onAutoLayout,
  onSelectEntity,
  onUpdateEntityText,
  onInsertSnippet,
  renderInlineEditor,
  renderContextMenu,
  selectedEntityId,
  fitViewTrigger = 0,
  autoLayoutOnEmptyPositions = false,
  emptyState,
}) => {
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [activeFilters, setActiveFilters] = useState<Set<DomainType>>(
    () => new Set<DomainType>(ALL_DOMAINS)
  );
  const [isAllSelected, setIsAllSelected] = useState(true);
  const [query, setQuery] = useState('');
  const [layoutDirection, setLayoutDirection] = useState<LayoutDirection>('TB');
  const [localPositions, setLocalPositions] = useState<
    Record<string, {x: number; y: number}>
  >({});
  const [isMiniMapActive, setIsMiniMapActive] = useState(false);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const {fitView, setCenter, screenToFlowPosition} = useReactFlow();

  const activateMiniMap = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    setIsMiniMapActive(true);
  }, []);

  const scheduleMiniMapFade = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      clearTimeout(fadeTimerRef.current);
    }
    fadeTimerRef.current = setTimeout(() => {
      setIsMiniMapActive(false);
      fadeTimerRef.current = null;
    }, MINIMAP_FADE_DELAY_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  const isDomainVisible = useCallback(
    (domain: DomainType) => isAllSelected || activeFilters.has(domain),
    [isAllSelected, activeFilters]
  );

  const defaultAutoPositions = useMemo(() => {
    if (!autoLayoutOnEmptyPositions) return undefined;
    const allNodes = buildCanvasNodes(project, {isDomainVisible: () => true});
    if (allNodes.length === 0) return undefined;
    const allEdges = buildCanvasEdges(
      project,
      new Set(allNodes.map(n => n.id))
    );
    return computeAutoLayout(allNodes, allEdges, {direction: layoutDirection});
  }, [autoLayoutOnEmptyPositions, project, layoutDirection]);

  const effectivePositionOverrides = useMemo(() => {
    if (!defaultAutoPositions && Object.keys(localPositions).length === 0) {
      return undefined;
    }
    return {
      ...defaultAutoPositions,
      ...localPositions,
    };
  }, [defaultAutoPositions, localPositions]);

  // Typing only re-filters these nodes. Rebuilding them would hand every node
  // new data and re-render the whole canvas on each keystroke.
  const builtNodes = useMemo(
    () =>
      buildCanvasNodes(project, {
        isDomainVisible,
        selectedEntityId,
        onSelectEntity,
        onUpdateEntityText,
        renderInlineEditor,
        positionOverrides: effectivePositionOverrides,
      }),
    [
      project,
      isDomainVisible,
      selectedEntityId,
      onSelectEntity,
      onUpdateEntityText,
      renderInlineEditor,
      effectivePositionOverrides,
    ]
  );

  const deferredQuery = useDeferredValue(query);
  const computedNodes = useMemo(
    () => filterNodesByQuery(builtNodes, deferredQuery),
    [builtNodes, deferredQuery]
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

  // Matches can sit far from the current view, so re-fit after the filter applies.
  const lastFitQuery = useRef(deferredQuery);
  useEffect(() => {
    if (lastFitQuery.current === deferredQuery) return;
    lastFitQuery.current = deferredQuery;
    const timer = setTimeout(
      () => fitView({padding: 0.2, maxZoom: 1.1, duration: 300}),
      50
    );
    return () => clearTimeout(timer);
  }, [deferredQuery, fitView]);

  useEffect(() => {
    setEdges(computedEdges);
  }, [computedEdges, setEdges]);

  const handleConnect: OnConnect = useCallback(
    (connection: Connection) => {
      if (!onConnectWire || !connection.source || !connection.target) return;

      const sourceNode = nodes.find(n => n.id === connection.source);
      const targetNode = nodes.find(n => n.id === connection.target);

      if (sourceNode && targetNode) {
        const sourceName = sourceNode.id.replace(
          /^(entity-|func-|ui-|table-|api-|event-|state-)/,
          ''
        );
        const targetName = targetNode.id.replace(
          /^(entity-|func-|ui-|table-|api-|event-|state-)/,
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
    (direction: LayoutDirection = layoutDirection) => {
      const measuredById = new Map(nodes.map(n => [n.id, n.measured]));
      const filtering = deferredQuery.trim() !== '';
      const visibleIds = new Set(nodes.map(n => n.id));
      const allNodes = buildCanvasNodes(project, {
        isDomainVisible: () => true,
      })
        .filter(n => !filtering || visibleIds.has(n.id))
        .map(n => ({...n, measured: measuredById.get(n.id)}));
      const allEdges = buildCanvasEdges(
        project,
        new Set(allNodes.map(n => n.id))
      );
      let layouted = computeAutoLayout(allNodes, allEdges, {direction});
      if (filtering) {
        // Lay out only what the filter shows, anchored where it already sits.
        const topLeft = (positions: Record<string, {x: number; y: number}>) => {
          const points = allNodes
            .filter(n => !n.parentId && positions[n.id])
            .map(n => positions[n.id]);
          return {
            x: Math.min(...points.map(p => p.x)),
            y: Math.min(...points.map(p => p.y)),
          };
        };
        const current = Object.fromEntries(
          builtNodes.map(n => [n.id, n.position])
        );
        const from = topLeft(layouted);
        const to = topLeft(current);
        const moved = Object.fromEntries(
          Object.entries(layouted).map(([id, p]) => [
            id,
            {x: p.x - from.x + to.x, y: p.y - from.y + to.y},
          ])
        );
        layouted = {...current, ...moved};
      }
      if (onAutoLayout) {
        onAutoLayout(layouted);
      } else {
        setLocalPositions(layouted);
      }
      setTimeout(() => {
        fitView({padding: 0.2, duration: 600});
      }, 50);
    },
    [
      nodes,
      builtNodes,
      deferredQuery,
      project,
      layoutDirection,
      onAutoLayout,
      fitView,
    ]
  );

  const handleToggleDirection = () => {
    const nextDirection: LayoutDirection =
      layoutDirection === 'TB' ? 'LR' : 'TB';
    setLayoutDirection(nextDirection);
    handleAutoLayout(nextDirection);
  };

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

  const hasAnyEntities =
    project.classes.length > 0 ||
    project.uiComponents.length > 0 ||
    (project.tables?.length ?? 0) > 0 ||
    (project.apiRoutes?.length ?? 0) > 0 ||
    (project.events?.length ?? 0) > 0 ||
    (project.states?.length ?? 0) > 0 ||
    (project.functions?.length ?? 0) > 0;

  return (
    <div
      className={`draftr-canvas-root h-full w-full flex flex-col bg-background select-none ${
        theme === 'dark' ? 'dark' : ''
      }`}
    >
      <div className="shrink-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/90 backdrop-blur-md px-3 py-2">
        <div className="flex flex-nowrap items-center gap-1 rounded-lg border border-border bg-background/60 p-1 overflow-x-auto max-w-full">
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
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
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

        <div className="relative flex-1 min-w-[140px] max-w-xs">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') setQuery('');
            }}
            placeholder="Search entities and members"
            aria-label="Search entities"
            className="w-full rounded-lg border border-border bg-background/60 py-1.5 pl-7 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-nowrap items-center gap-1 rounded-lg border border-border bg-background/60 p-1 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => handleAutoLayout(layoutDirection)}
            title="Auto-organize layout (Hierarchical)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md text-foreground hover:bg-accent transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>Auto Layout</span>
          </button>
          <button
            type="button"
            onClick={handleToggleDirection}
            title="Toggle layout direction (top-bottom or left-right)"
            className="inline-flex items-center px-2 py-1 text-xs font-medium rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors whitespace-nowrap shrink-0"
          >
            {layoutDirection}
          </button>
          <button
            type="button"
            onClick={handleCenterContent}
            title="Center to Content"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md text-foreground hover:bg-accent transition-colors whitespace-nowrap shrink-0"
          >
            <Maximize2 className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="hidden sm:inline">Center to Content</span>
            <span className="sm:hidden">Center</span>
          </button>
          {selectedEntityId && (
            <button
              type="button"
              onClick={handleCenterSelected}
              title="Focus Selected Entity"
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors whitespace-nowrap shrink-0"
            >
              <Focus className="h-3.5 w-3.5 shrink-0" />
              <span>Focus</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative flex-1 min-h-0">
        {!hasAnyEntities && emptyState ? (
          emptyState
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            colorMode={theme}
            nodesConnectable={Boolean(onConnectWire)}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={handleConnect}
            onMoveStart={activateMiniMap}
            onMoveEnd={scheduleMiniMapFade}
            onNodeDragStart={activateMiniMap}
            onNodeClick={(_, node) => {
              setContextMenu(null);
              onSelectEntity?.(node.id);
            }}
            onPaneClick={() => {
              setContextMenu(null);
              onSelectEntity?.(null);
            }}
            onPaneContextMenu={e => {
              if (!renderContextMenu || !onInsertSnippet) return;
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
              scheduleMiniMapFade();
              if (onNodeDragStop) {
                onNodeDragStop(node.id, node.position);
              } else if (!node.parentId) {
                setLocalPositions(prev => ({
                  ...prev,
                  [node.id]: node.position,
                }));
              }
            }}
            minZoom={0.05}
            onlyRenderVisibleElements={nodes.length > 80}
            fitView
            fitViewOptions={{padding: 0.2, duration: 600}}
            className="bg-dot-pattern"
          >
            <Background gap={16} size={1} />
            <Controls className="draftr-controls" />
            <MiniMap
              className={`draftr-minimap ${isMiniMapActive ? 'draftr-minimap--active' : ''}`}
              nodeColor={n => MINIMAP_COLORS[n.type || ''] || '#a855f7'}
              maskColor={
                theme === 'dark'
                  ? 'rgba(0, 0, 0, 0.45)'
                  : 'rgba(15, 23, 42, 0.14)'
              }
            />
          </ReactFlow>
        )}
        {hasAnyEntities && deferredQuery.trim() && nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
            No entities match &ldquo;{deferredQuery.trim()}&rdquo;
          </div>
        )}
      </div>

      {contextMenu && renderContextMenu && onInsertSnippet && (
        <div
          style={{
            top: Math.min(contextMenu.y, window.innerHeight - 380),
            left: Math.min(contextMenu.x, window.innerWidth - 220),
          }}
          className="fixed z-50 min-w-[200px] rounded-lg border border-border bg-popover/95 backdrop-blur-md p-1.5 shadow-xl text-popover-foreground text-xs animate-in fade-in zoom-in-95 duration-100"
          onClick={e => e.stopPropagation()}
        >
          {renderContextMenu(snippet => {
            onInsertSnippet(snippet);
            setContextMenu(null);
          })}
        </div>
      )}
    </div>
  );
};

/** Interactive XYFlow architecture diagram shared across `@draftr/web` and `apps/vscode`. */
export const ArchitectureCanvas: React.FC<ArchitectureCanvasProps> = props => (
  <ReactFlowProvider>
    <InnerCanvas {...props} />
  </ReactFlowProvider>
);
