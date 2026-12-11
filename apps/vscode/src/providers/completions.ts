import {
  type AutocompleteItem,
  suggestCompletions,
} from '@draftr/language-service';
import * as vscode from 'vscode';

import {createProjectFromText} from '../utils/project';

function mapCompletionKind(
  kind: AutocompleteItem['kind']
): vscode.CompletionItemKind {
  switch (kind) {
    case 'class':
      return vscode.CompletionItemKind.Class;
    case 'method':
      return vscode.CompletionItemKind.Method;
    case 'table':
      return vscode.CompletionItemKind.Struct;
    case 'type':
      return vscode.CompletionItemKind.TypeParameter;
    case 'keyword':
    default:
      return vscode.CompletionItemKind.Keyword;
  }
}

/** Provides context-aware draftr completions backed by `@draftr/language-service`. */
export class DraftrCompletionItemProvider
  implements vscode.CompletionItemProvider
{
  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position
  ): vscode.ProviderResult<vscode.CompletionItem[]> {
    const line = document.lineAt(position.line).text;
    const cursorOffset = position.character;

    const linePrefix = line.slice(0, cursorOffset);
    const match = linePrefix.match(/([-+#A-Za-z0-9_$.]+)$/);
    const prefixLength = match ? match[1].length : 0;
    const range = new vscode.Range(
      new vscode.Position(position.line, cursorOffset - prefixLength),
      position
    );

    const text = document.getText();
    const project = createProjectFromText(text, document.fileName);
    const offset =
      typeof document.offsetAt === 'function'
        ? document.offsetAt(position)
        : text.split('\n').slice(0, position.line).join('\n').length +
          (position.line > 0 ? 1 : 0) +
          position.character;
    const rawSuggestions = suggestCompletions(text, offset, project);

    return rawSuggestions.map((suggestion: AutocompleteItem) => {
      const item = new vscode.CompletionItem(suggestion.label);
      item.range = {inserting: range, replacing: range};

      if (
        suggestion.label.startsWith('+') ||
        suggestion.label.startsWith('-') ||
        suggestion.label.startsWith('#')
      ) {
        item.filterText = suggestion.label[0];
      }

      item.kind = mapCompletionKind(suggestion.kind);
      item.insertText = suggestion.insertText;
      if (suggestion.detail) {
        item.detail = suggestion.detail;
      }

      return item;
    });
  }
}

/** Registers the draftr completion provider on trigger characters. */
export function registerCompletions(
  context: vscode.ExtensionContext
): vscode.Disposable {
  const provider = new DraftrCompletionItemProvider();
  const disposable = vscode.languages.registerCompletionItemProvider(
    'draftr',
    provider,
    '.',
    ':',
    ' ',
    '+',
    '-',
    '#',
    '>'
  );
  context.subscriptions.push(disposable);
  return disposable;
}
