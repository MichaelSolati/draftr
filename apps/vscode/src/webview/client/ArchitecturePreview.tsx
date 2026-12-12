import '@xyflow/react/dist/style.css';

import {type ArchitectureProject} from '@draftr/core';
import {
  Background,
  Controls,
  type Edge,
  MiniMap,
  type Node,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import React, {useEffect, useState} from 'react';

import {
  buildPreviewGraph,
  type PreviewDirection,
  type PreviewNodeData,
} from './graphBuilder';

export interface VsCodeWebviewApi {
  postMessage: (msg: unknown) => void;
  setState: (state: unknown) => void;
  getState: () => unknown;
}

declare const acquireVsCodeApi: (() => VsCodeWebviewApi) | undefined;

let cachedVsCodeApi: VsCodeWebviewApi | null | undefined;

function getVsCodeApi(): VsCodeWebviewApi | null {
  if (cachedVsCodeApi !== undefined) {
    return cachedVsCodeApi;
  }

  try {
    cachedVsCodeApi =
      typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;
  } catch {
    cachedVsCodeApi = null;
  }
  return cachedVsCodeApi;
}

function isSyncMessage(
  data: unknown
): data is {type: 'sync'; project: ArchitectureProject} {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as {type?: unknown}).type === 'sync' &&
    typeof (data as {project?: unknown}).project === 'object' &&
    (data as {project?: unknown}).project !== null
  );
}

function renderNodeCard(data: PreviewNodeData): React.ReactNode {
  return (
    <div className={`draftr-node node-${data.variant}`}>
      <div className={`node-badge badge-${data.variant}`}>{data.badge}</div>
      <div className="node-title">{data.title}</div>
      <div className="node-meta">{data.meta}</div>
    </div>
  );
}

export interface ArchitecturePreviewProps {
  vscodeApi?: VsCodeWebviewApi | null;
}

/** Interactive VS Code webview diagram that stays in sync with the active `.draftr` document. */
export const ArchitecturePreview: React.FC<ArchitecturePreviewProps> = ({
  vscodeApi,
}) => {
  const [project, setProject] = useState<ArchitectureProject | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [direction, setDirection] = useState<PreviewDirection>('TB');

  useEffect(() => {
    const api = vscodeApi === undefined ? getVsCodeApi() : vscodeApi;

    const handleMessage = (event: MessageEvent) => {
      if (isSyncMessage(event.data)) {
        setProject(event.data.project);
      }
    };

    window.addEventListener('message', handleMessage);
    api?.postMessage({type: 'ready'});

    return () => window.removeEventListener('message', handleMessage);
  }, [vscodeApi]);

  useEffect(() => {
    if (!project) return;

    const built = buildPreviewGraph(project, direction);
    setNodes(
      built.nodes.map(node => ({
        id: node.id,
        type: 'default',
        position: node.position,
        data: {label: renderNodeCard(node.data)},
      }))
    );
    setEdges(built.edges);
  }, [project, direction, setNodes, setEdges]);

  const toggleDirection = () => {
    setDirection(prev => (prev === 'TB' ? 'LR' : 'TB'));
  };

  return (
    <div className="draftr-preview-container">
      <div className="draftr-toolbar">
        <span className="toolbar-title">draftr Architecture Preview</span>
        <div className="toolbar-actions">
          <button
            type="button"
            className="toolbar-btn"
            onClick={toggleDirection}
            title="Toggle layout direction (top-bottom or left-right)"
          >
            Layout: {direction}
          </button>
          {project && (
            <span className="toolbar-stats">
              {nodes.length} entities • {edges.length} edges
            </span>
          )}
        </div>
      </div>
      <div className="canvas-wrapper">
        {nodes.length === 0 ? (
          <div className="empty-preview-state">
            <div className="empty-title">draftr Architecture Diagram</div>
            <p className="empty-desc">
              Define entities such as <code>class</code>, <code>ui</code>,{' '}
              <code>api</code>, <code>db</code>, <code>event</code>, or{' '}
              <code>state</code> in your document to render the diagram here.
            </p>
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            fitView
          >
            <Background
              color="var(--vscode-editor-lineHighlightBackground, #2d3748)"
              gap={16}
            />
            <Controls />
            <MiniMap
              nodeColor="#8b5cf6"
              maskColor="rgba(0, 0, 0, 0.4)"
              style={{background: 'var(--vscode-editor-background, #1e1e1e)'}}
            />
          </ReactFlow>
        )}
      </div>
    </div>
  );
};
