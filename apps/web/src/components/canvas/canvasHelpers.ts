import {
  type ArchitectureProject,
  type ConnectionEdge,
  type DomainType,
} from '@draftr/core';
import {extractEntityRawSnippet} from '@draftr/language-service';
import {type Edge, MarkerType, type Node} from '@xyflow/react';

export const ALL_DOMAINS: readonly DomainType[] = [
  'logic',
  'ui',
  'database',
  'api',
  'event',
  'state',
];

export interface BuildCanvasNodesOptions {
  isDomainVisible: (domain: DomainType) => boolean;
  selectedEntityId?: string | null;
  onSelectEntity?: (entityId: string | null) => void;
  onUpdateEntityText?: (entityName: string, newSnippet: string) => void;
}

export interface EdgeVisualStyle {
  strokeColor: string;
  isAnimated: boolean;
  dashArray?: string;
  edgeLabel: string;
}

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
    case 'foreignKey':
      return {
        strokeColor: '#10b981',
        isAnimated: false,
        edgeLabel: conn.targetMember
          ? `fk → ${conn.targetMember}`
          : 'references',
      };
    case 'emits':
      return {
        strokeColor: '#8b5cf6',
        isAnimated: true,
        dashArray: '4,4',
        edgeLabel: conn.targetMember
          ? `emits → ${conn.targetMember}()`
          : 'emits',
      };
    case 'invokes':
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

export function buildCanvasNodes(
  project: ArchitectureProject,
  options: BuildCanvasNodesOptions
): Node[] {
  const {
    isDomainVisible,
    selectedEntityId,
    onSelectEntity,
    onUpdateEntityText,
  } = options;
  const list: Node[] = [];

  if (isDomainVisible('logic')) {
    project.classes.forEach((cls, idx) => {
      const defaultPos = {
        x: 60 + (idx % 3) * 320,
        y: 60 + Math.floor(idx / 3) * 280,
      };
      const rawSnippet =
        extractEntityRawSnippet(project.rawOutlineText, cls.name) || undefined;

      list.push({
        id: cls.id,
        type: 'classNode',
        position: cls.position || defaultPos,
        data: {
          ...cls,
          rawSnippet,
          project,
          onSelectEntity,
          onUpdateText: onUpdateEntityText,
        } as unknown as Record<string, unknown>,
        selected: selectedEntityId === cls.id,
      });
    });
  }

  if (isDomainVisible('ui')) {
    project.uiComponents.forEach((ui, idx) => {
      const defaultPos = {
        x: 60 + (idx % 3) * 280,
        y: 420 + Math.floor(idx / 3) * 200,
      };
      list.push({
        id: ui.id,
        type: 'uiNode',
        position: ui.position || defaultPos,
        data: ui as unknown as Record<string, unknown>,
        selected: selectedEntityId === ui.id,
      });
    });
  }

  if (isDomainVisible('database')) {
    project.tables?.forEach((tbl, idx) => {
      const defaultPos = {
        x: 60 + (idx % 3) * 300,
        y: 720 + Math.floor(idx / 3) * 240,
      };
      list.push({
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
        x: 1040,
        y: 60 + idx * 240,
      };
      list.push({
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
        x: 1040,
        y: 560 + idx * 140,
      };
      list.push({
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
        x: 1040,
        y: 840 + idx * 160,
      };
      list.push({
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

export function buildCanvasEdges(
  project: ArchitectureProject,
  visibleNodeIds: Set<string>
): Edge[] {
  return project.connections
    .filter(
      conn =>
        visibleNodeIds.has(conn.sourceId) && visibleNodeIds.has(conn.targetId)
    )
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
