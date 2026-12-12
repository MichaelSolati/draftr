import {randomBytes} from 'node:crypto';

import * as vscode from 'vscode';

import {createProjectFromText} from '../utils/project';

const INITIAL_SYNC_DELAY_MS = 100;

function isDraftrDocument(document: vscode.TextDocument): boolean {
  return (
    document.languageId === 'draftr' || document.fileName.endsWith('.draftr')
  );
}

function isReadyMessage(message: unknown): boolean {
  return (
    typeof message === 'object' &&
    message !== null &&
    (message as {type?: unknown}).type === 'ready'
  );
}

async function resolvePreviewDocument(
  uri?: vscode.Uri
): Promise<vscode.TextDocument | undefined> {
  if (uri instanceof vscode.Uri) {
    try {
      return await vscode.workspace.openTextDocument(uri);
    } catch {
      // Fall through to editor and workspace lookup.
    }
  }

  const activeDoc = vscode.window.activeTextEditor?.document;
  if (activeDoc && isDraftrDocument(activeDoc)) {
    return activeDoc;
  }

  const visibleMatch = vscode.window.visibleTextEditors.find(editor =>
    isDraftrDocument(editor.document)
  );
  if (visibleMatch) {
    return visibleMatch.document;
  }

  try {
    const files = await vscode.workspace.findFiles(
      '**/*.draftr',
      '**/node_modules/**',
      1
    );
    if (files.length > 0) {
      const foundDoc = await vscode.workspace.openTextDocument(files[0]);
      await vscode.window.showTextDocument(foundDoc, vscode.ViewColumn.One);
      return foundDoc;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

/** Manages the singleton VS Code webview panel that renders a live `.draftr` diagram. */
export class DraftrPreviewPanel {
  public static currentPanel: DraftrPreviewPanel | undefined;
  public static readonly viewType = 'draftrPreview';

  private readonly _panel: vscode.WebviewPanel;
  private readonly _extensionUri: vscode.Uri;
  private _document: vscode.TextDocument;
  private _disposables: vscode.Disposable[] = [];
  private _initialSyncTimer: ReturnType<typeof setTimeout> | undefined;

  /** Creates a preview panel beside the active editor, or reveals and retargets the existing one. */
  public static createOrShow(
    extensionUri: vscode.Uri,
    document: vscode.TextDocument
  ): void {
    const column = vscode.ViewColumn.Beside;

    if (DraftrPreviewPanel.currentPanel) {
      DraftrPreviewPanel.currentPanel._panel.reveal(column);
      DraftrPreviewPanel.currentPanel.setDocument(document);
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      DraftrPreviewPanel.viewType,
      `Preview: ${vscode.workspace.asRelativePath(document.fileName)}`,
      column,
      {
        enableScripts: true,
        localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'dist')],
        retainContextWhenHidden: true,
      }
    );

    DraftrPreviewPanel.currentPanel = new DraftrPreviewPanel(
      panel,
      extensionUri,
      document
    );
  }

  private constructor(
    panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    document: vscode.TextDocument
  ) {
    this._panel = panel;
    this._extensionUri = extensionUri;
    this._document = document;

    this._panel.webview.html = this._buildWebviewHtml(this._panel.webview);
    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

    this._panel.onDidChangeViewState(
      event => {
        if (event.webviewPanel.visible) {
          this.syncProject();
        }
      },
      null,
      this._disposables
    );

    this._panel.webview.onDidReceiveMessage(
      message => {
        if (isReadyMessage(message)) {
          this.syncProject();
        }
      },
      null,
      this._disposables
    );

    vscode.workspace.onDidChangeTextDocument(
      event => {
        if (event.document.uri.toString() === this._document.uri.toString()) {
          this.syncProject();
        }
      },
      null,
      this._disposables
    );

    this._initialSyncTimer = setTimeout(
      () => this.syncProject(),
      INITIAL_SYNC_DELAY_MS
    );
  }

  /** Switches the preview panel to track `document` and pushes a fresh graph snapshot. */
  public setDocument(document: vscode.TextDocument): void {
    this._document = document;
    this._panel.title = `Preview: ${vscode.workspace.asRelativePath(document.fileName)}`;
    this.syncProject();
  }

  /** Parses the tracked `.draftr` document and posts a `sync` payload to the webview. */
  public syncProject(): void {
    try {
      const project = createProjectFromText(
        this._document.getText(),
        this._document.fileName
      );
      this._panel.webview.postMessage({
        type: 'sync',
        project,
      });
    } catch {
      // Skip posting when document text cannot be materialized into a snapshot.
    }
  }

  /** Tears down the panel, cancels pending timers, and releases subscriptions. */
  public dispose(): void {
    if (this._initialSyncTimer !== undefined) {
      clearTimeout(this._initialSyncTimer);
      this._initialSyncTimer = undefined;
    }

    DraftrPreviewPanel.currentPanel = undefined;
    this._panel.dispose();

    while (this._disposables.length > 0) {
      this._disposables.pop()?.dispose();
    }
  }

  private _buildWebviewHtml(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview.js')
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview.css')
    );
    const nonce = randomBytes(16).toString('hex');
    const csp = [
      "default-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `script-src 'nonce-${nonce}'`,
      `font-src ${webview.cspSource}`,
      `img-src ${webview.cspSource} data:`,
    ].join('; ');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <title>draftr Architecture Preview</title>
  <link rel="stylesheet" href="${styleUri}">
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

/** Registers the `draftr.openPreview` command on the extension context. */
export function registerPreviewPanel(
  context: vscode.ExtensionContext
): vscode.Disposable {
  const disposable = vscode.commands.registerCommand(
    'draftr.openPreview',
    async (uri?: vscode.Uri) => {
      const document = await resolvePreviewDocument(uri);
      if (!document) {
        vscode.window.showInformationMessage(
          'Open or create a draftr (.draftr) file to view the architecture diagram.'
        );
        return;
      }

      DraftrPreviewPanel.createOrShow(context.extensionUri, document);
    }
  );
  context.subscriptions.push(disposable);
  return disposable;
}
