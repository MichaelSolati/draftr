import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

const vscodeMocks = vi.hoisted(() => {
  const disposable = () => ({dispose: vi.fn()});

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

  class MockSemanticTokensLegend {
    constructor(
      public readonly tokenTypes: string[],
      public readonly tokenModifiers: string[] = []
    ) {}
  }

  const diagnosticCollection = {
    set: vi.fn(),
    delete: vi.fn(),
    clear: vi.fn(),
    dispose: vi.fn(),
  };

  const languages = {
    registerDocumentSemanticTokensProvider: vi.fn(disposable),
    createDiagnosticCollection: vi.fn(() => diagnosticCollection),
    registerCompletionItemProvider: vi.fn(disposable),
    registerDocumentSymbolProvider: vi.fn(disposable),
    registerDefinitionProvider: vi.fn(disposable),
    registerHoverProvider: vi.fn(disposable),
    registerCodeActionsProvider: vi.fn(disposable),
    registerOnTypeFormattingEditProvider: vi.fn(disposable),
  };

  const workspace = {
    textDocuments: [] as unknown[],
    asRelativePath: vi.fn((fileName: string) => fileName),
    onDidOpenTextDocument: vi.fn(disposable),
    onDidChangeTextDocument: vi.fn(disposable),
    onDidCloseTextDocument: vi.fn(disposable),
    openTextDocument: vi.fn(),
    findFiles: vi.fn(async () => []),
  };

  const panelDispose = vi.fn();
  const windowObj = {
    createWebviewPanel: vi.fn(() => ({
      title: 'Preview',
      reveal: vi.fn(),
      dispose: panelDispose,
      onDidDispose: vi.fn(disposable),
      onDidChangeViewState: vi.fn(disposable),
      webview: {
        html: '',
        cspSource: 'vscode-webview://test',
        asWebviewUri: vi.fn((uri: MockUri) => `webview:${uri.fsPath}`),
        postMessage: vi.fn(),
        onDidReceiveMessage: vi.fn(disposable),
      },
    })),
    activeTextEditor: undefined,
    visibleTextEditors: [],
    showTextDocument: vi.fn(),
    showInformationMessage: vi.fn(),
  };

  const commands = {
    registerCommand:
      vi.fn<
        (
          commandId: string,
          handler: unknown
        ) => {dispose: ReturnType<typeof vi.fn>}
      >(disposable),
  };

  return {
    MockUri,
    MockSemanticTokensLegend,
    languages,
    workspace,
    windowObj,
    commands,
    panelDispose,
    reset: () => {
      Object.values(languages).forEach(fn => fn.mockClear());
      workspace.onDidOpenTextDocument.mockClear();
      workspace.onDidChangeTextDocument.mockClear();
      workspace.onDidCloseTextDocument.mockClear();
      windowObj.createWebviewPanel.mockClear();
      panelDispose.mockClear();
      commands.registerCommand.mockClear();
    },
  };
});

vi.mock('vscode', () => ({
  CodeActionKind: {QuickFix: 'quickfix'},
  DiagnosticSeverity: {Error: 0, Warning: 1, Information: 2, Hint: 3},
  ViewColumn: {One: 1, Beside: 2},
  Uri: vscodeMocks.MockUri,
  SemanticTokensLegend: vscodeMocks.MockSemanticTokensLegend,
  languages: vscodeMocks.languages,
  workspace: vscodeMocks.workspace,
  window: vscodeMocks.windowObj,
  commands: vscodeMocks.commands,
}));

import type * as vscode from 'vscode';

import {activate, deactivate} from './extension';
import {DraftrPreviewPanel} from './webview/previewPanel';

describe('draftr VS Code extension lifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vscodeMocks.reset();
    DraftrPreviewPanel.currentPanel?.dispose();
  });

  afterEach(() => {
    DraftrPreviewPanel.currentPanel?.dispose();
    vi.useRealTimers();
  });

  it('registers all seven language providers and only draftr.openPreview on activate', () => {
    const context = {
      extensionUri: vscodeMocks.MockUri.file('/ext'),
      subscriptions: [] as vscode.Disposable[],
    } as unknown as vscode.ExtensionContext;

    activate(context);

    expect(
      vscodeMocks.languages.registerDocumentSemanticTokensProvider
    ).toHaveBeenCalledWith(
      {language: 'draftr'},
      expect.anything(),
      expect.anything()
    );
    expect(
      vscodeMocks.languages.createDiagnosticCollection
    ).toHaveBeenCalledWith('draftr');
    expect(
      vscodeMocks.languages.registerCompletionItemProvider
    ).toHaveBeenCalledWith(
      'draftr',
      expect.anything(),
      '.',
      ':',
      ' ',
      '+',
      '-',
      '#',
      '>'
    );
    expect(
      vscodeMocks.languages.registerDocumentSymbolProvider
    ).toHaveBeenCalledWith('draftr', expect.anything());
    expect(
      vscodeMocks.languages.registerDefinitionProvider
    ).toHaveBeenCalledWith('draftr', expect.anything());
    expect(vscodeMocks.languages.registerHoverProvider).toHaveBeenCalledWith(
      'draftr',
      expect.anything()
    );
    expect(
      vscodeMocks.languages.registerCodeActionsProvider
    ).toHaveBeenCalledWith('draftr', expect.anything(), expect.anything());
    expect(
      vscodeMocks.languages.registerOnTypeFormattingEditProvider
    ).toHaveBeenCalledWith('draftr', expect.anything(), ' ');

    const commandIds = vscodeMocks.commands.registerCommand.mock.calls.map(
      call => call[0]
    );
    expect(commandIds).toEqual(['draftr.openPreview']);
    expect(context.subscriptions.length).toBeGreaterThanOrEqual(10);
  });

  it('disposes an active preview panel on deactivate and handles idle deactivate', () => {
    expect(() => deactivate()).not.toThrow();

    const doc = {
      uri: vscodeMocks.MockUri.file('/workspace/app.draftr'),
      fileName: '/workspace/app.draftr',
      languageId: 'draftr',
      getText: () => 'class App',
    } as unknown as vscode.TextDocument;

    DraftrPreviewPanel.createOrShow(
      vscodeMocks.MockUri.file('/ext') as unknown as vscode.Uri,
      doc
    );
    expect(DraftrPreviewPanel.currentPanel).toBeDefined();

    deactivate();

    expect(DraftrPreviewPanel.currentPanel).toBeUndefined();
    expect(vscodeMocks.panelDispose).toHaveBeenCalledTimes(1);
  });
});
