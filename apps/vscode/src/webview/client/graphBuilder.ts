import dagre from '@dagrejs/dagre';
import {type ArchitectureProject, type ConnectionEdge} from '@draftr/core';
import {type Edge} from '@xyflow/react';

export type PreviewDirection = 'TB' | 'LR';

export type PreviewVariant =
  | 'class'
  | 'ui'
  | 'table'
  | 'api'
  | 'event'
  | 'state';

export interface PreviewNodeData {
  badge: string;
  variant: PreviewVariant;
  title: string;
  meta: string;
}

export interface PreviewNode {
  id: string;
  position: {x: number; y: number};
  data: PreviewNodeData;
}

const NODE_WIDTH = 260;
const NODE_HEIGHT = 160;
const UNRESOLVED_PREFIX = 'unresolved-';
const TARGET_PREFIXES = [
  'entity-',
  'ui-',
  'table-',
  'api-',
  'event-',
  'state-',
] as const;

function appendUniqueNode(
  nodes: PreviewNode[],
  seenIds: Set<string>,
  id: string,
  data: PreviewNodeData
): void {
  if (seenIds.has(id)) return;
  seenIds.add(id);
  nodes.push({id, position: {x: 0, y: 0}, data});
}

function collectNodes(project: ArchitectureProject): PreviewNode[] {
  const nodes: PreviewNode[] = [];
  const seenIds = new Set<string>();

  for (const cls of project.classes ?? []) {
    const badge =
      cls.kind === 'interface'
        ? 'interface'
        : cls.kind === 'abstract'
          ? 'abstract class'
          : 'class';
    appendUniqueNode(nodes, seenIds, cls.id, {
      badge,
      variant: 'class',
      title: cls.name,
      meta: `${cls.properties?.length ?? 0} prop(s) • ${cls.methods?.length ?? 0} method(s)`,
    });
  }

  for (const ui of project.uiComponents ?? []) {
    appendUniqueNode(nodes, seenIds, ui.id, {
      badge: 'ui',
      variant: 'ui',
      title: ui.name,
      meta: `${ui.boundLogicEntities?.length ?? 0} bound service(s)`,
    });
  }

  for (const tbl of project.tables ?? []) {
    appendUniqueNode(nodes, seenIds, tbl.id, {
      badge: 'db',
      variant: 'table',
      title: tbl.name,
      meta: `${tbl.columns?.length ?? 0} column(s)`,
    });
  }

  for (const api of project.apiRoutes ?? []) {
    appendUniqueNode(nodes, seenIds, api.id, {
      badge: 'api',
      variant: 'api',
      title: api.path,
      meta: `${api.endpoints?.length ?? 0} endpoint(s)`,
    });
  }

  for (const ev of project.events ?? []) {
    appendUniqueNode(nodes, seenIds, ev.id, {
      badge: 'event',
      variant: 'event',
      title: ev.name,
      meta: ev.payloadType || 'void',
    });
  }

  for (const st of project.states ?? []) {
    appendUniqueNode(nodes, seenIds, st.id, {
      badge: 'state',
      variant: 'state',
      title: st.name,
      meta: `${st.fields?.length ?? 0} field(s)`,
    });
  }

  return nodes;
}

function resolveTargetId(targetId: string, nodeIds: Set<string>): string {
  if (!targetId.startsWith(UNRESOLVED_PREFIX)) {
    return targetId;
  }

  const rawName = targetId.slice(UNRESOLVED_PREFIX.length);
  for (const prefix of TARGET_PREFIXES) {
    const candidate = `${prefix}${rawName}`;
    if (nodeIds.has(candidate)) {
      return candidate;
    }
  }
  return targetId;
}

function getEdgeStyle(type: ConnectionEdge['type']): {
  stroke: string;
  strokeWidth: number;
  strokeDasharray?: string;
} {
  switch (type) {
    case 'binds':
      return {stroke: '#3b82f6', strokeWidth: 2};
    case 'render':
      return {stroke: '#38bdf8', strokeWidth: 2, strokeDasharray: '5,5'};
    case 'emit':
    case 'emits':
    case 'dispatch':
      return {stroke: '#f43f5e', strokeWidth: 2};
    case 'query':
    case 'mutate':
      return {stroke: '#06b6d4', strokeWidth: 2};
    case 'foreignKey':
      return {stroke: '#10b981', strokeWidth: 2};
    case 'inherits':
    case 'implements':
      return {stroke: '#a855f7', strokeWidth: 2};
    default:
      return {stroke: '#8b5cf6', strokeWidth: 2};
  }
}

function collectEdges(
  project: ArchitectureProject,
  nodeIds: Set<string>
): Edge[] {
  const edges: Edge[] = [];
  const seenEdgeIds = new Set<string>();

  for (const conn of project.connections ?? []) {
    if (seenEdgeIds.has(conn.id)) continue;
    seenEdgeIds.add(conn.id);

    edges.push({
      id: conn.id,
      source: conn.sourceId,
      target: resolveTargetId(conn.targetId, nodeIds),
      animated: conn.type === 'invokes' || conn.type === 'binds',
      label: conn.type,
      style: getEdgeStyle(conn.type),
    });
  }

  return edges;
}

/** Computes rounded Dagre positions for preview cards in top-bottom or left-right order. */
export function layoutPreviewNodes(
  nodes: PreviewNode[],
  edges: Edge[],
  direction: PreviewDirection = 'TB'
): Record<string, {x: number; y: number}> {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({
    rankdir: direction,
    nodesep: 60,
    ranksep: 80,
    marginx: 40,
    marginy: 40,
  });

  for (const node of nodes) {
    graph.setNode(node.id, {width: NODE_WIDTH, height: NODE_HEIGHT});
  }

  for (const edge of edges) {
    if (graph.hasNode(edge.source) && graph.hasNode(edge.target)) {
      graph.setEdge(edge.source, edge.target);
    }
  }

  dagre.layout(graph);

  const positions: Record<string, {x: number; y: number}> = {};
  for (const node of nodes) {
    const layouted = graph.node(node.id);
    if (layouted) {
      positions[node.id] = {
        x: Math.round(layouted.x - NODE_WIDTH / 2),
        y: Math.round(layouted.y - NODE_HEIGHT / 2),
      };
    }
  }

  return positions;
}

/** Converts an `ArchitectureProject` into deduplicated, auto-laid-out preview nodes and edges. */
export function buildPreviewGraph(
  project: ArchitectureProject,
  direction: PreviewDirection = 'TB'
): {nodes: PreviewNode[]; edges: Edge[]} {
  const rawNodes = collectNodes(project);
  const nodeIds = new Set(rawNodes.map(node => node.id));
  const edges = collectEdges(project, nodeIds);
  const positions = layoutPreviewNodes(rawNodes, edges, direction);

  const nodes = rawNodes.map(node => ({
    ...node,
    position: positions[node.id] ?? {x: 0, y: 0},
  }));

  return {nodes, edges};
}
