import dagre from '@dagrejs/dagre';
import {type Edge, type Node} from '@xyflow/react';

export type LayoutDirection = 'TB' | 'LR';

export interface LayoutOptions {
  direction?: LayoutDirection;
  nodeWidth?: number;
  nodeHeight?: number;
  nodeSep?: number;
  rankSep?: number;
}

function resolveDimension(
  measured: number | undefined,
  styled: unknown,
  explicit: number | undefined,
  fallback: number
): number {
  if (typeof measured === 'number' && measured > 0) return measured;
  if (typeof styled === 'number' && styled > 0) return styled;
  if (typeof explicit === 'number' && explicit > 0) return explicit;
  return fallback;
}

function resolveRootNodeId(
  nodeId: string,
  nodeById: Map<string, Node>
): string {
  let currentId = nodeId;
  const visited = new Set<string>([currentId]);
  let parentId = nodeById.get(currentId)?.parentId;
  while (parentId && !visited.has(parentId) && nodeById.has(parentId)) {
    visited.add(parentId);
    currentId = parentId;
    parentId = nodeById.get(currentId)?.parentId;
  }
  return currentId;
}

/**
 * Computes hierarchical Dagre positions for top-level nodes while leaving
 * nested sub-flow children at their relative parent coordinates.
 */
export function computeAutoLayout(
  nodes: Node[],
  edges: Edge[],
  options: LayoutOptions = {}
): Record<string, {x: number; y: number}> {
  const {
    direction = 'TB',
    nodeWidth = 360,
    nodeHeight = 240,
    nodeSep = 80,
    rankSep = 100,
  } = options;

  const nodeById = new Map(nodes.map(node => [node.id, node]));
  const topLevelNodes = nodes.filter(node => !node.parentId);

  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: direction,
    nodesep: nodeSep,
    ranksep: rankSep,
    marginx: 40,
    marginy: 40,
  });

  topLevelNodes.forEach(node => {
    const width = resolveDimension(
      node.measured?.width,
      node.style?.width,
      node.width,
      nodeWidth
    );
    const height = resolveDimension(
      node.measured?.height,
      node.style?.height,
      node.height,
      nodeHeight
    );
    dagreGraph.setNode(node.id, {width, height});
  });

  edges.forEach(edge => {
    const sourceRoot = resolveRootNodeId(edge.source, nodeById);
    const targetRoot = resolveRootNodeId(edge.target, nodeById);
    if (
      sourceRoot !== targetRoot &&
      dagreGraph.hasNode(sourceRoot) &&
      dagreGraph.hasNode(targetRoot)
    ) {
      dagreGraph.setEdge(sourceRoot, targetRoot);
    }
  });

  dagre.layout(dagreGraph);

  const positions: Record<string, {x: number; y: number}> = {};
  topLevelNodes.forEach(node => {
    const layoutedNode = dagreGraph.node(node.id);
    if (layoutedNode) {
      const width = resolveDimension(
        node.measured?.width,
        node.style?.width,
        node.width,
        nodeWidth
      );
      const height = resolveDimension(
        node.measured?.height,
        node.style?.height,
        node.height,
        nodeHeight
      );
      positions[node.id] = {
        x: Math.round(layoutedNode.x - width / 2),
        y: Math.round(layoutedNode.y - height / 2),
      };
    }
  });

  return positions;
}
