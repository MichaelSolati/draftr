import {
  type ArchitectureProject,
  type ConnectionEdge,
  type DomainType,
  type UIComponentSpec,
} from '@draftr/core';
import {extractEntityRawSnippet} from '@draftr/language-service';
import {type Edge, MarkerType, type Node} from '@xyflow/react';
import type React from 'react';

import {type InlineClassEditorProps} from './nodes/ClassNode';

export const ALL_DOMAINS: readonly DomainType[] = [
  'logic',
  'ui',
  'database',
  'api',
  'event',
  'state',
];

const UI_LEAF_WIDTH = 220;
const UI_LEAF_BASE_HEIGHT = 68;
const UI_HEADER_HEIGHT = 40;
const UI_PAD_X = 16;
const UI_PAD_TOP = 16;
const UI_PAD_BOTTOM = 16;
const UI_CHILD_GAP = 14;
const UI_MIN_CONTAINER_WIDTH = 240;

export interface BuildCanvasNodesOptions {
  isDomainVisible: (domain: DomainType) => boolean;
  selectedEntityId?: string | null;
  onSelectEntity?: (entityId: string | null) => void;
  onUpdateEntityText?: (entityName: string, newSnippet: string) => void;
  renderInlineEditor?: (props: InlineClassEditorProps) => React.ReactNode;
  positionOverrides?: Record<string, {x: number; y: number}>;
}

export interface EdgeVisualStyle {
  strokeColor: string;
  isAnimated: boolean;
  dashArray?: string;
  edgeLabel: string;
}

interface UISubflowLayout {
  width: number;
  height: number;
  contentStartY: number;
  childPositions: Map<string, {x: number; y: number}>;
}

function estimateBoundServicesHeight(boundCount: number): number {
  return boundCount > 0 ? 32 + Math.ceil(boundCount / 2) * 26 : 0;
}

function isPositionWithinParent(
  pos: {x: number; y: number},
  childSize: UISubflowLayout,
  parentLayout: UISubflowLayout
): boolean {
  return (
    pos.x >= 0 &&
    pos.y >= parentLayout.contentStartY - 8 &&
    pos.x + childSize.width <= parentLayout.width &&
    pos.y + childSize.height <= parentLayout.height
  );
}

function buildUICanvasNodes(
  uiComponents: UIComponentSpec[],
  selectedEntityId: string | null | undefined,
  seenIds: Set<string>
): Node[] {
  const uniqueUIs: UIComponentSpec[] = [];
  const uiById = new Map<string, UIComponentSpec>();

  uiComponents.forEach(ui => {
    if (seenIds.has(ui.id) || uiById.has(ui.id)) return;
    uiById.set(ui.id, ui);
    uniqueUIs.push(ui);
  });

  const childrenByParent = new Map<string, UIComponentSpec[]>();
  uniqueUIs.forEach(ui => {
    if (ui.parentId && ui.parentId !== ui.id && uiById.has(ui.parentId)) {
      const siblings = childrenByParent.get(ui.parentId) ?? [];
      siblings.push(ui);
      childrenByParent.set(ui.parentId, siblings);
    }
  });

  const layoutCache = new Map<string, UISubflowLayout>();
  const computeLayout = (
    ui: UIComponentSpec,
    visiting: Set<string>
  ): UISubflowLayout => {
    const cached = layoutCache.get(ui.id);
    if (cached) return cached;

    const boundHeight = estimateBoundServicesHeight(
      ui.boundLogicEntities?.length ?? 0
    );
    const directChildren = (childrenByParent.get(ui.id) ?? []).filter(
      child => !visiting.has(child.id)
    );

    if (directChildren.length === 0) {
      const leafLayout: UISubflowLayout = {
        width: UI_LEAF_WIDTH,
        height:
          boundHeight > 0
            ? UI_HEADER_HEIGHT + 24 + boundHeight
            : UI_LEAF_BASE_HEIGHT,
        contentStartY: UI_HEADER_HEIGHT,
        childPositions: new Map(),
      };
      layoutCache.set(ui.id, leafLayout);
      return leafLayout;
    }

    const nextVisiting = new Set(visiting);
    nextVisiting.add(ui.id);

    const contentStartY = UI_HEADER_HEIGHT + boundHeight + UI_PAD_TOP;
    let currentY = contentStartY;
    let maxChildWidth = 0;
    const childPositions = new Map<string, {x: number; y: number}>();

    directChildren.forEach(child => {
      const childLayout = computeLayout(child, nextVisiting);
      childPositions.set(child.id, {x: UI_PAD_X, y: currentY});
      maxChildWidth = Math.max(maxChildWidth, childLayout.width);
      currentY += childLayout.height + UI_CHILD_GAP;
    });

    const containerLayout: UISubflowLayout = {
      width: Math.max(UI_MIN_CONTAINER_WIDTH, maxChildWidth + UI_PAD_X * 2),
      height: currentY - UI_CHILD_GAP + UI_PAD_BOTTOM,
      contentStartY,
      childPositions,
    };
    layoutCache.set(ui.id, containerLayout);
    return containerLayout;
  };

  uniqueUIs.forEach(ui => computeLayout(ui, new Set()));

  const emitted: Node[] = [];
  let rootIndex = 0;

  const emitTree = (
    ui: UIComponentSpec,
    parentId?: string,
    parentLayout?: UISubflowLayout
  ) => {
    if (seenIds.has(ui.id)) return;
    seenIds.add(ui.id);

    const ownLayout = layoutCache.get(ui.id)!;
    const directChildren = (childrenByParent.get(ui.id) ?? []).filter(
      child => !seenIds.has(child.id)
    );
    const isContainer = directChildren.length > 0;
    const isNested = Boolean(parentId && parentLayout);

    let position: {x: number; y: number};
    if (isNested && parentLayout) {
      const fallbackPos = parentLayout.childPositions.get(ui.id) ?? {
        x: UI_PAD_X,
        y: parentLayout.contentStartY,
      };
      position =
        ui.position &&
        isPositionWithinParent(ui.position, ownLayout, parentLayout)
          ? ui.position
          : fallbackPos;
    } else {
      const defaultPos = {
        x: 60 + (rootIndex % 3) * 340,
        y: 440 + Math.floor(rootIndex / 3) * 240,
      };
      rootIndex += 1;
      position = ui.position || defaultPos;
    }

    const node: Node = {
      id: ui.id,
      type: 'uiNode',
      position,
      data: {
        ...ui,
        isContainer,
        isNested,
      } as unknown as Record<string, unknown>,
      selected: selectedEntityId === ui.id,
    };

    if (parentId) {
      node.parentId = parentId;
      node.extent = 'parent';
    }

    if (isContainer) {
      node.style = {width: ownLayout.width, height: ownLayout.height};
    } else if (isNested) {
      node.style = {width: ownLayout.width};
    }

    emitted.push(node);

    directChildren.forEach(child => {
      emitTree(child, ui.id, ownLayout);
    });
  };

  uniqueUIs.forEach(ui => {
    const hasValidParent =
      Boolean(ui.parentId) && ui.parentId !== ui.id && uiById.has(ui.parentId!);
    if (!hasValidParent) {
      emitTree(ui);
    }
  });

  // Emit any remaining cyclic nodes as roots so nothing is silently dropped.
  uniqueUIs.forEach(ui => {
    if (!seenIds.has(ui.id)) {
      emitTree(ui);
    }
  });

  return emitted;
}

const MEMBER_LISTS = ['methods', 'properties', 'columns', 'fields'] as const;

function searchableText(node: Node): string[] {
  const data = node.data as Record<string, unknown>;
  const texts = [data.name, data.path].filter(
    (value): value is string => typeof value === 'string'
  );
  for (const key of MEMBER_LISTS) {
    const list = data[key];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const name = (item as {name?: unknown} | null)?.name;
      if (typeof name === 'string') texts.push(name);
    }
  }
  return texts;
}

/**
 * Keeps nodes whose name, path, or member names contain `query`, plus the
 * child nodes of a match (nodes whose `parentId` chain reaches it) and the
 * parent nodes of any kept node.
 */
export function filterNodesByQuery(nodes: Node[], query: string): Node[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return nodes;

  const byId = new Map(nodes.map(node => [node.id, node]));
  const matched = new Set(
    nodes
      .filter(node =>
        searchableText(node).some(text => text.toLowerCase().includes(needle))
      )
      .map(node => node.id)
  );
  const ancestorsOf = (node: Node): string[] => {
    const chain: string[] = [];
    let parentId = node.parentId;
    while (parentId && !chain.includes(parentId)) {
      chain.push(parentId);
      parentId = byId.get(parentId)?.parentId;
    }
    return chain;
  };

  const keep = new Set(matched);
  for (const node of nodes) {
    if (ancestorsOf(node).some(id => matched.has(id))) keep.add(node.id);
  }
  for (const id of [...keep]) {
    const node = byId.get(id);
    if (node) ancestorsOf(node).forEach(ancestor => keep.add(ancestor));
  }
  return nodes.filter(node => keep.has(node.id));
}

/** Resolves a member handle ID for class or table entities when the member exists. */
export function resolveMemberHandle(
  project: ArchitectureProject,
  entityId: string,
  memberName?: string
): string | undefined {
  if (!memberName) return undefined;

  if (entityId.startsWith('entity-')) {
    const cls = project.classes?.find(c => c.id === entityId);
    if (!cls) return undefined;
    const hasMeth = cls.methods?.some(m => m.name === memberName);
    const hasProp = cls.properties?.some(p => p.name === memberName);
    return hasMeth || hasProp ? memberName : undefined;
  }

  if (entityId.startsWith('table-')) {
    const tbl = project.tables?.find(t => t.id === entityId);
    return tbl?.columns?.some(c => c.name === memberName)
      ? memberName
      : undefined;
  }

  return undefined;
}

/** Returns stroke, animation, dash, and label styling for a connection edge. */
export function getEdgeVisualStyle(conn: ConnectionEdge): EdgeVisualStyle {
  switch (conn.type) {
    case 'inherits':
      return {
        strokeColor: '#a855f7',
        isAnimated: false,
        edgeLabel: 'extends',
      };
    case 'implements':
      return {
        strokeColor: '#06b6d4',
        isAnimated: false,
        dashArray: '5,5',
        edgeLabel: 'implements',
      };
    case 'binds':
      return {
        strokeColor: '#0284c7',
        isAnimated: false,
        dashArray: '5,5',
        edgeLabel: 'binds',
      };
    case 'render':
      return {
        strokeColor: '#0284c7',
        isAnimated: false,
        dashArray: '5,5',
        edgeLabel: 'renders',
      };
    case 'foreignKey':
      return {
        strokeColor: '#10b981',
        isAnimated: false,
        edgeLabel: conn.targetMember
          ? `fk → ${conn.targetMember}`
          : 'references',
      };
    case 'emits':
    case 'emit':
    case 'dispatch':
      return {
        strokeColor: '#8b5cf6',
        isAnimated: true,
        dashArray: '4,4',
        edgeLabel: conn.targetMember
          ? `emits → ${conn.targetMember}()`
          : 'emits',
      };
    case 'query':
    case 'mutate':
      return {
        strokeColor: '#06b6d4',
        isAnimated: false,
        edgeLabel: conn.type,
      };
    case 'invokes':
    case 'call':
      return {
        strokeColor: '#0284c7',
        isAnimated: false,
        dashArray: '5,5',
        edgeLabel: 'calls',
      };
    default:
      return {
        strokeColor: '#f59e0b',
        isAnimated: false,
        edgeLabel: '',
      };
  }
}

/**
 * Converts visible architecture entities into deduplicated XYFlow nodes,
 * placing nested UI components inside parent sub-flow containers.
 */
export function buildCanvasNodes(
  project: ArchitectureProject,
  options: BuildCanvasNodesOptions
): Node[] {
  const {
    isDomainVisible,
    selectedEntityId,
    onSelectEntity,
    onUpdateEntityText,
    renderInlineEditor,
    positionOverrides,
  } = options;
  const list: Node[] = [];
  const seenIds = new Set<string>();

  const pushUniqueNode = (node: Node) => {
    if (seenIds.has(node.id)) return;
    seenIds.add(node.id);
    const overriddenPosition =
      !node.parentId && positionOverrides?.[node.id]
        ? positionOverrides[node.id]
        : node.position;
    list.push({...node, position: overriddenPosition});
  };

  if (isDomainVisible('logic')) {
    project.classes.forEach((cls, idx) => {
      const defaultPos = {
        x: 60 + (idx % 3) * 440,
        y: 60 + Math.floor(idx / 3) * 320,
      };
      const rawSnippet =
        extractEntityRawSnippet(project.rawOutlineText, cls.name) || undefined;

      pushUniqueNode({
        id: cls.id,
        type: 'classNode',
        position: cls.position || defaultPos,
        data: {
          ...cls,
          rawSnippet,
          project,
          onSelectEntity,
          onUpdateText: onUpdateEntityText,
          renderInlineEditor,
        } as unknown as Record<string, unknown>,
        selected: selectedEntityId === cls.id,
      });
    });

    const functionsTop = 60 + Math.ceil(project.classes.length / 3) * 320;
    project.functions?.forEach((fn, idx) => {
      pushUniqueNode({
        id: fn.id,
        type: 'functionNode',
        position: fn.position || {
          x: 60 + (idx % 4) * 300,
          y: functionsTop + Math.floor(idx / 4) * 120,
        },
        data: fn as unknown as Record<string, unknown>,
        selected: selectedEntityId === fn.id,
      });
    });
  }

  if (isDomainVisible('ui')) {
    buildUICanvasNodes(project.uiComponents, selectedEntityId, seenIds).forEach(
      node => {
        const overriddenPosition =
          !node.parentId && positionOverrides?.[node.id]
            ? positionOverrides[node.id]
            : node.position;
        list.push({...node, position: overriddenPosition});
      }
    );
  }

  if (isDomainVisible('database')) {
    project.tables?.forEach((tbl, idx) => {
      const defaultPos = {
        x: 60 + (idx % 3) * 340,
        y: 720 + Math.floor(idx / 3) * 260,
      };
      pushUniqueNode({
        id: tbl.id,
        type: 'tableNode',
        position: tbl.position || defaultPos,
        data: tbl as unknown as Record<string, unknown>,
        selected: selectedEntityId === tbl.id,
      });
    });
  }

  if (isDomainVisible('api')) {
    project.apiRoutes?.forEach((api, idx) => {
      const defaultPos = {
        x: 1000,
        y: 60 + idx * 240,
      };
      pushUniqueNode({
        id: api.id,
        type: 'apiNode',
        position: api.position || defaultPos,
        data: api as unknown as Record<string, unknown>,
        selected: selectedEntityId === api.id,
      });
    });
  }

  if (isDomainVisible('event')) {
    project.events?.forEach((ev, idx) => {
      const defaultPos = {
        x: 1000,
        y: 520 + idx * 160,
      };
      pushUniqueNode({
        id: ev.id,
        type: 'eventNode',
        position: ev.position || defaultPos,
        data: ev as unknown as Record<string, unknown>,
        selected: selectedEntityId === ev.id,
      });
    });
  }

  if (isDomainVisible('state')) {
    project.states?.forEach((st, idx) => {
      const defaultPos = {
        x: 1000,
        y: 740 + idx * 180,
      };
      pushUniqueNode({
        id: st.id,
        type: 'stateNode',
        position: st.position || defaultPos,
        data: st as unknown as Record<string, unknown>,
        selected: selectedEntityId === st.id,
      });
    });
  }

  return list;
}

/** Converts visible architecture connections into deduplicated XYFlow edges. */
export function buildCanvasEdges(
  project: ArchitectureProject,
  visibleNodeIds: Set<string>
): Edge[] {
  const seenEdgeIds = new Set<string>();

  return project.connections
    .filter(conn => {
      if (
        seenEdgeIds.has(conn.id) ||
        !visibleNodeIds.has(conn.sourceId) ||
        !visibleNodeIds.has(conn.targetId)
      ) {
        return false;
      }
      seenEdgeIds.add(conn.id);
      return true;
    })
    .map(conn => {
      const {strokeColor, isAnimated, dashArray, edgeLabel} =
        getEdgeVisualStyle(conn);
      const sourceHandle = resolveMemberHandle(
        project,
        conn.sourceId,
        conn.sourceMember
      );
      const targetHandle = resolveMemberHandle(
        project,
        conn.targetId,
        conn.targetMember
      );

      return {
        id: conn.id,
        source: conn.sourceId,
        sourceHandle,
        target: conn.targetId,
        targetHandle,
        animated: isAnimated,
        type: 'smoothstep',
        pathOptions: {
          borderRadius: 16,
          offset: 20,
        },
        style: {
          stroke: strokeColor,
          strokeWidth: 2,
          strokeDasharray: dashArray,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: strokeColor,
          width: 14,
          height: 14,
        },
        label: edgeLabel,
        labelStyle: {
          fontSize: 10,
          fontWeight: 600,
          fill: 'hsl(var(--foreground))',
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        },
        labelBgStyle: {
          fill: 'hsl(var(--card))',
          fillOpacity: 0.95,
          stroke: strokeColor,
          strokeWidth: 1,
          rx: 4,
          ry: 4,
        },
        labelBgPadding: [6, 3] as [number, number],
      };
    });
}
