import {ArchitectureCanvas} from '@draftr/canvas';
import {type ArchitectureProject} from '@draftr/core';
import React, {useEffect, useState} from 'react';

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

/** Detects whether VS Code's webview host is currently using a light or dark theme. */
export function detectVsCodeTheme(): 'light' | 'dark' {
  const classes = document.body.classList;
  if (
    classes.contains('vscode-light') ||
    classes.contains('vscode-high-contrast-light')
  ) {
    return 'light';
  }
  return 'dark';
}

export interface ArchitecturePreviewProps {
  vscodeApi?: VsCodeWebviewApi | null;
}

const EMPTY_PREVIEW_STATE = (
  <div className="empty-preview-state">
    <div className="empty-title">draftr Architecture Diagram</div>
    <p className="empty-desc">
      Define entities such as <code>class</code>, <code>ui</code>,{' '}
      <code>api</code>, <code>db</code>, <code>event</code>, or{' '}
      <code>state</code> in your document to render the diagram here.
    </p>
  </div>
);

/** VS Code webview host wrapping the shared `@draftr/canvas` architecture renderer. */
export const ArchitecturePreview: React.FC<ArchitecturePreviewProps> = ({
  vscodeApi,
}) => {
  const [project, setProject] = useState<ArchitectureProject | null>(null);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(detectVsCodeTheme);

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
    const observer = new MutationObserver(() => {
      setTheme(detectVsCodeTheme());
    });
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  if (!project) {
    return EMPTY_PREVIEW_STATE;
  }

  return (
    <ArchitectureCanvas
      project={project}
      theme={theme}
      selectedEntityId={selectedEntityId}
      onSelectEntity={setSelectedEntityId}
      autoLayoutOnEmptyPositions
      emptyState={EMPTY_PREVIEW_STATE}
    />
  );
};
