import {
  getEnclosingBlockKind,
  resolveShortcutExpansion,
} from '@draftr/language-service';
import * as vscode from 'vscode';

/** Expands line-start typing shortcuts (`+ `, `- `, `# `, `-> `) on Space in VS Code. */
export class DraftrOnTypeFormattingProvider
  implements vscode.OnTypeFormattingEditProvider
{
  provideOnTypeFormattingEdits(
    document: vscode.TextDocument,
    position: vscode.Position,
    ch: string
  ): vscode.TextEdit[] {
    if (ch !== ' ' || position.character < 2) {
      return [];
    }

    const lineText = document.lineAt(position.line).text;
    const prefixBeforeSpace = lineText.slice(0, position.character - 1);
    const precedingLines: string[] = [];
    for (let i = 0; i < position.line; i++) {
      precedingLines.push(document.lineAt(i).text);
    }

    const context = getEnclosingBlockKind(precedingLines, position.line);
    const expansion = resolveShortcutExpansion(prefixBeforeSpace, context);
    if (!expansion) {
      return [];
    }

    const replaceRange = new vscode.Range(
      new vscode.Position(position.line, expansion.startColumn),
      position
    );
    return [vscode.TextEdit.replace(replaceRange, expansion.replacement)];
  }
}

/** Registers the draftr on-type shortcut expansion provider triggered by Space. */
export function registerOnTypeFormatting(
  context: vscode.ExtensionContext
): vscode.Disposable {
  const provider = new DraftrOnTypeFormattingProvider();
  const disposable = vscode.languages.registerOnTypeFormattingEditProvider(
    'draftr',
    provider,
    ' '
  );
  context.subscriptions.push(disposable);
  return disposable;
}
