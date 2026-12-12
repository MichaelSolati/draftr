import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

type Listener<T> = (event: T) => void;

const vscodeMocks = vi.hoisted(() => {
  class MockUri {
    constructor(public readonly fsPath: string) {}
    toString(): string {
      return `file://${this.fsPath}`;
    }
    static file(p: string): MockUri {
      return new MockUri(p);
    }
    static joinPath(base: MockUri, ...segments: string[]): MockUri {
      return new MockUri([base.fsPath, ...segments].join('/'));
    }
  }

  let disposeListener: Listener<void> | undefined;
  let viewStateListener:
    | Listener<{webviewPanel: {visible: boolean}}>
    | undefined;
  let messageListener: Listener<unknown> | undefined;
  let docChangeListener: Listener<{document: MockTextDocument}> | undefined;
  let registeredCommandHandler: ((uri?: MockUri) => Promise<void>) | undefined;

  interface MockTextDocument {
    uri: MockUri;
    fileName: string;
    languageId: string;
    getText: () => string;
  }

  const createdPanels: Array<{
    title: string;
    reveal: ReturnType<typeof vi.fn>;
    dispose: ReturnType<typeof vi.fn>;
    webview: {
      html: string;
      cspSource: string;
      asWebviewUri: ReturnType<typeof vi.fn>;
      postMessage: ReturnType<typeof vi.fn>;
      onDidReceiveMessage: ReturnType<typeof vi.fn>;
    };
  }> = [];

  const createWebviewPanel = vi.fn((_viewType: string, title: string) => {
    const panel = {
      title,
      reveal: vi.fn(),
      dispose: vi.fn(),
      onDidDispose: vi.fn((cb: Listener<void>) => {
        disposeListener = cb;
        return {dispose: vi.fn()};
      }),
      onDidChangeViewState: vi.fn(
        (cb: Listener<{webviewPanel: {visible: boolean}}>) => {
          viewStateListener = cb;
          return {dispose: vi.fn()};
        }
      ),
      webview: {
        html: '',
        cspSource: 'vscode-webview://test-source',
        asWebviewUri: vi.fn((uri: MockUri) => `webview:${uri.fsPath}`),
        postMessage: vi.fn(),
        onDidReceiveMessage: vi.fn((cb: Listener<unknown>) => {
          messageListener = cb;
          return {dispose: vi.fn()};
        }),
      },
    };
    createdPanels.push(panel);
    return panel;
  });

  const windowObj = {
    createWebviewPanel,
    activeTextEditor: undefined as {document: MockTextDocument} | undefined,
    visibleTextEditors: [] as Array<{document: MockTextDocument}>,
    showTextDocument: vi.fn(async () => undefined),
    showInformationMessage: vi.fn(),
  };

  const workspaceObj = {
    asRelativePath: vi.fn((fileName: string) =>
      fileName.replace(/^\/workspace\//, '')
    ),
    onDidChangeTextDocument: vi.fn(
      (cb: Listener<{document: MockTextDocument}>) => {
        docChangeListener = cb;
        return {dispose: vi.fn()};
      }
    ),
    openTextDocument: vi.fn(),
    findFiles: vi.fn(async () => [] as MockUri[]),
  };

  const commandsObj = {
    registerCommand: vi.fn(
      (_id: string, handler: (uri?: MockUri) => Promise<void>) => {
        registeredCommandHandler = handler;
        return {dispose: vi.fn()};
      }
    ),
  };

  return {
    MockUri,
    createdPanels,
    windowObj,
    workspaceObj,
    commandsObj,
    getListeners: () => ({
      disposeListener,
      viewStateListener,
      messageListener,
      docChangeListener,
      registeredCommandHandler,
    }),
    reset: () => {
      createdPanels.length = 0;
      disposeListener = undefined;
      viewStateListener = undefined;
      messageListener = undefined;
      docChangeListener = undefined;
      registeredCommandHandler = undefined;
      windowObj.activeTextEditor = undefined;
      windowObj.visibleTextEditors = [];
      createWebviewPanel.mockClear();
      windowObj.showTextDocument.mockClear();
      windowObj.showInformationMessage.mockClear();
      workspaceObj.asRelativePath.mockClear();
      workspaceObj.onDidChangeTextDocument.mockClear();
      workspaceObj.openTextDocument.mockReset();
      workspaceObj.findFiles.mockReset();
      workspaceObj.findFiles.mockResolvedValue([]);
      commandsObj.registerCommand.mockClear();
    },
  };
});

vi.mock('vscode', () => ({
  ViewColumn: {One: 1, Beside: 2},
  Uri: vscodeMocks.MockUri,
  window: vscodeMocks.windowObj,
  workspace: vscodeMocks.workspaceObj,
  commands: vscodeMocks.commandsObj,
}));

import * as vscode from 'vscode';

import {DraftrPreviewPanel, registerPreviewPanel} from './previewPanel';

function createMockDocument(
  fileName: string,
  text: string,
  languageId = 'draftr'
): vscode.TextDocument {
  return {
    uri: vscodeMocks.MockUri.file(fileName),
    fileName,
    languageId,
    getText: () => text,
  } as unknown as vscode.TextDocument;
}

describe('DraftrPreviewPanel', () => {
  const extensionUri = vscodeMocks.MockUri.file(
    '/ext'
  ) as unknown as vscode.Uri;

  beforeEach(() => {
    vi.useFakeTimers();
    vscodeMocks.reset();
    DraftrPreviewPanel.currentPanel?.dispose();
  });

  afterEach(() => {
    DraftrPreviewPanel.currentPanel?.dispose();
    vi.useRealTimers();
  });

  it('creates a webview panel with cryptographic CSP nonce and local assets', () => {
    const doc = createMockDocument(
      '/workspace/app.draftr',
      'class AuthService\n  login(): void'
    );

    DraftrPreviewPanel.createOrShow(extensionUri, doc);

    expect(vscodeMocks.windowObj.createWebviewPanel).toHaveBeenCalledWith(
      'draftrPreview',
      'Preview: app.draftr',
      vscode.ViewColumn.Beside,
      expect.objectContaining({
        enableScripts: true,
        retainContextWhenHidden: true,
      })
    );

    const panel = vscodeMocks.createdPanels[0];
    expect(panel.webview.html).toContain('webview:/ext/dist/webview.js');
    expect(panel.webview.html).toContain('webview:/ext/dist/webview.css');
    expect(panel.webview.html).toContain("base-uri 'none'");
    expect(panel.webview.html).toContain("form-action 'none'");
    expect(panel.webview.html).not.toContain('https:');

    const nonceMatch = panel.webview.html.match(/nonce-([0-9a-f]{32})/);
    expect(nonceMatch).not.toBeNull();
    expect(panel.webview.html).toContain(`nonce="${nonceMatch![1]}"`);
  });

  it('reuses and reveals the existing panel when switching documents', () => {
    const first = createMockDocument('/workspace/one.draftr', 'class First');
    const second = createMockDocument('/workspace/two.draftr', 'class Second');

    DraftrPreviewPanel.createOrShow(extensionUri, first);
    DraftrPreviewPanel.createOrShow(extensionUri, second);

    expect(vscodeMocks.windowObj.createWebviewPanel).toHaveBeenCalledTimes(1);
    const panel = vscodeMocks.createdPanels[0];
    expect(panel.reveal).toHaveBeenCalledWith(vscode.ViewColumn.Beside);
    expect(panel.title).toBe('Preview: two.draftr');
    expect(panel.webview.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'sync',
        project: expect.objectContaining({name: '/workspace/two.draftr'}),
      })
    );
  });

  it('syncs on ready messages, visibility changes, and matching document edits', () => {
    const doc = createMockDocument('/workspace/app.draftr', 'class Order');
    const otherDoc = createMockDocument(
      '/workspace/other.draftr',
      'class Other'
    );

    DraftrPreviewPanel.createOrShow(extensionUri, doc);
    const panel = vscodeMocks.createdPanels[0];
    const listeners = vscodeMocks.getListeners();

    panel.webview.postMessage.mockClear();

    listeners.messageListener?.(null);
    listeners.messageListener?.({type: 'unknown'});
    expect(panel.webview.postMessage).not.toHaveBeenCalled();

    listeners.messageListener?.({type: 'ready'});
    expect(panel.webview.postMessage).toHaveBeenCalledTimes(1);

    listeners.viewStateListener?.({webviewPanel: {visible: false}});
    expect(panel.webview.postMessage).toHaveBeenCalledTimes(1);
    listeners.viewStateListener?.({webviewPanel: {visible: true}});
    expect(panel.webview.postMessage).toHaveBeenCalledTimes(2);

    listeners.docChangeListener?.({document: otherDoc as never});
    expect(panel.webview.postMessage).toHaveBeenCalledTimes(2);
    listeners.docChangeListener?.({document: doc as never});
    expect(panel.webview.postMessage).toHaveBeenCalledTimes(3);
  });

  it('clears the initial sync timer and resets currentPanel on dispose', () => {
    const doc = createMockDocument('/workspace/app.draftr', 'class Order');

    DraftrPreviewPanel.createOrShow(extensionUri, doc);
    const panel = vscodeMocks.createdPanels[0];

    DraftrPreviewPanel.currentPanel?.dispose();
    vi.advanceTimersByTime(500);

    expect(DraftrPreviewPanel.currentPanel).toBeUndefined();
    expect(panel.dispose).toHaveBeenCalledTimes(1);
    expect(panel.webview.postMessage).not.toHaveBeenCalled();
  });

  it('runs the initial delayed sync when not disposed early', () => {
    const doc = createMockDocument('/workspace/app.draftr', 'state CartState');

    DraftrPreviewPanel.createOrShow(extensionUri, doc);
    const panel = vscodeMocks.createdPanels[0];
    expect(panel.webview.postMessage).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(panel.webview.postMessage).toHaveBeenCalledTimes(1);
  });
});

describe('registerPreviewPanel', () => {
  const extensionUri = vscodeMocks.MockUri.file(
    '/ext'
  ) as unknown as vscode.Uri;

  beforeEach(() => {
    vi.useFakeTimers();
    vscodeMocks.reset();
    DraftrPreviewPanel.currentPanel?.dispose();
  });

  afterEach(() => {
    DraftrPreviewPanel.currentPanel?.dispose();
    vi.useRealTimers();
  });

  function setupCommand(): (uri?: unknown) => Promise<void> {
    const context = {
      extensionUri,
      subscriptions: [] as vscode.Disposable[],
    } as unknown as vscode.ExtensionContext;
    registerPreviewPanel(context);
    expect(context.subscriptions).toHaveLength(1);
    return vscodeMocks.getListeners().registeredCommandHandler as (
      uri?: unknown
    ) => Promise<void>;
  }

  it('opens the document passed via explicit Uri argument', async () => {
    const handler = setupCommand();
    const targetUri = vscodeMocks.MockUri.file('/workspace/direct.draftr');
    const doc = createMockDocument('/workspace/direct.draftr', 'class Direct');
    vscodeMocks.workspaceObj.openTextDocument.mockResolvedValue(doc);

    await handler(targetUri);

    expect(vscodeMocks.workspaceObj.openTextDocument).toHaveBeenCalledWith(
      targetUri
    );
    expect(vscodeMocks.createdPanels).toHaveLength(1);
    expect(vscodeMocks.createdPanels[0].title).toBe('Preview: direct.draftr');
  });

  it('uses the active draftr editor when called without arguments', async () => {
    const handler = setupCommand();
    const doc = createMockDocument('/workspace/active.draftr', 'ui Dashboard');
    vscodeMocks.windowObj.activeTextEditor = {document: doc as never};

    await handler();

    expect(vscodeMocks.createdPanels).toHaveLength(1);
    expect(vscodeMocks.createdPanels[0].title).toBe('Preview: active.draftr');
  });

  it('falls back to a visible draftr editor when active editor is not draftr', async () => {
    const handler = setupCommand();
    const tsDoc = createMockDocument(
      '/workspace/index.ts',
      'export const x = 1;',
      'typescript'
    );
    const draftrDoc = createMockDocument(
      '/workspace/visible.draftr',
      'db Users'
    );
    vscodeMocks.windowObj.activeTextEditor = {document: tsDoc as never};
    vscodeMocks.windowObj.visibleTextEditors = [{document: draftrDoc as never}];

    await handler();

    expect(vscodeMocks.createdPanels).toHaveLength(1);
    expect(vscodeMocks.createdPanels[0].title).toBe('Preview: visible.draftr');
  });

  it('falls back to workspace findFiles when no draftr editor is visible', async () => {
    const handler = setupCommand();
    const foundUri = vscodeMocks.MockUri.file('/workspace/sample.draftr');
    const foundDoc = createMockDocument(
      '/workspace/sample.draftr',
      'event OrderCreated'
    );
    vscodeMocks.workspaceObj.findFiles.mockResolvedValue([foundUri]);
    vscodeMocks.workspaceObj.openTextDocument.mockResolvedValue(foundDoc);

    await handler();

    expect(vscodeMocks.windowObj.showTextDocument).toHaveBeenCalledWith(
      foundDoc,
      vscode.ViewColumn.One
    );
    expect(vscodeMocks.createdPanels).toHaveLength(1);
  });

  it('shows an informational message when no draftr document is available', async () => {
    const handler = setupCommand();

    await handler();

    expect(vscodeMocks.createdPanels).toHaveLength(0);
    expect(vscodeMocks.windowObj.showInformationMessage).toHaveBeenCalledWith(
      'Open or create a draftr (.draftr) file to view the architecture diagram.'
    );
  });
});
