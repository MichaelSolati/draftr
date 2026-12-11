import * as vscode from 'vscode';

const DIRECT_DB_VERB_RE =
  /\b(binds|call|calls|query|mutate)\s+([A-Za-z0-9_$]+)/;

/** Provides Quick Fix code actions for draftr architectural lint diagnostics. */
export class DraftrCodeActionProvider implements vscode.CodeActionProvider {
  provideCodeActions(
    document: vscode.TextDocument,
    range: vscode.Range | vscode.Selection,
    context: vscode.CodeActionContext
  ): vscode.ProviderResult<(vscode.Command | vscode.CodeAction)[]> {
    void range;
    const actions: vscode.CodeAction[] = [];

    for (const diagnostic of context.diagnostics) {
      if (diagnostic.source !== 'draftr') continue;

      if (
        diagnostic.code === 'ui-direct-db' ||
        (typeof diagnostic.code === 'string' &&
          diagnostic.code.startsWith('ui-db-leak'))
      ) {
        const action = new vscode.CodeAction(
          'Insert intermediate service layer binding',
          vscode.CodeActionKind.QuickFix
        );
        action.diagnostics = [diagnostic];
        action.isPreferred = true;

        const line = document.lineAt(diagnostic.range.start.line);
        const replacement = line.text.replace(
          DIRECT_DB_VERB_RE,
          (_, verb: string) =>
            verb === 'binds' ? 'binds AppService' : 'call AppService'
        );
        const edit = new vscode.WorkspaceEdit();
        edit.replace(document.uri, line.range, replacement);
        action.edit = edit;
        actions.push(action);
      }
    }

    return actions;
  }
}

/** Registers Quick Fix code actions for draftr diagnostics. */
export function registerCodeActions(
  context: vscode.ExtensionContext
): vscode.Disposable {
  const provider = new DraftrCodeActionProvider();
  const disposable = vscode.languages.registerCodeActionsProvider(
    'draftr',
    provider,
    {
      providedCodeActionKinds: [vscode.CodeActionKind.QuickFix],
    }
  );
  context.subscriptions.push(disposable);
  return disposable;
}
