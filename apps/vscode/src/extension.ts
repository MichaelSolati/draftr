import type * as vscode from 'vscode';

import {registerCodeActions} from './providers/codeActions';
import {registerCompletions} from './providers/completions';
import {registerDefinitions} from './providers/definitions';
import {registerDiagnostics} from './providers/diagnostics';
import {registerOnTypeFormatting} from './providers/formatting';
import {registerHover} from './providers/hover';
import {registerSemanticTokens} from './providers/semanticTokens';
import {registerSymbols} from './providers/symbols';
import {DraftrPreviewPanel, registerPreviewPanel} from './webview/previewPanel';

/** Activates the draftr VS Code extension and registers all language and preview features. */
export function activate(context: vscode.ExtensionContext): void {
  registerSemanticTokens(context);
  registerDiagnostics(context);
  registerCompletions(context);
  registerSymbols(context);
  registerDefinitions(context);
  registerHover(context);
  registerCodeActions(context);
  registerOnTypeFormatting(context);
  registerPreviewPanel(context);
}

/** Disposes any open preview panel when the draftr VS Code extension deactivates. */
export function deactivate(): void {
  DraftrPreviewPanel.currentPanel?.dispose();
}
