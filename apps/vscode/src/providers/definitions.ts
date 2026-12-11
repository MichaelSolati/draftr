import {parseOutline} from '@draftr/core';
import * as vscode from 'vscode';

import {escapeRegExp, findLineByRegex} from '../utils/project';

/** Resolves Go-to-Definition locations for draftr entities and dotted member calls. */
export class DraftrDefinitionProvider implements vscode.DefinitionProvider {
  provideDefinition(
    document: vscode.TextDocument,
    position: vscode.Position
  ): vscode.ProviderResult<vscode.Definition> {
    const wordRange = document.getWordRangeAtPosition(
      position,
      /[A-Za-z0-9_$]+/
    );
    if (!wordRange) return null;

    const word = document.getText(wordRange);
    const escapedWord = escapeRegExp(word);
    const lineText = document.lineAt(position.line).text;
    const project = parseOutline(document.getText());

    if (project.classes.some(c => c.name === word)) {
      const match = findLineByRegex(
        document,
        new RegExp(
          `^\\s*(?:abstract\\s+class|interface|class|type|function)\\s+${escapedWord}\\b`
        )
      );
      if (match) return new vscode.Location(document.uri, match.range);
    }

    if ((project.tables || []).some(t => t.name === word)) {
      const match = findLineByRegex(
        document,
        new RegExp(`^\\s*(?:db|table)\\s+${escapedWord}\\b`)
      );
      if (match) return new vscode.Location(document.uri, match.range);
    }

    if (project.uiComponents.some(u => u.name === word)) {
      const match = findLineByRegex(
        document,
        new RegExp(`^\\s*ui\\s+${escapedWord}\\b`)
      );
      if (match) return new vscode.Location(document.uri, match.range);
    }

    if ((project.events || []).some(e => e.name === word)) {
      const match = findLineByRegex(
        document,
        new RegExp(`^\\s*event\\s+${escapedWord}\\b`)
      );
      if (match) return new vscode.Location(document.uri, match.range);
    }

    if ((project.states || []).some(s => s.name === word)) {
      const match = findLineByRegex(
        document,
        new RegExp(`^\\s*state\\s+${escapedWord}\\b`)
      );
      if (match) return new vscode.Location(document.uri, match.range);
    }

    if (lineText.includes(`.${word}`)) {
      const match = findLineByRegex(
        document,
        new RegExp(
          `^\\s*(?:[+\\-#]|(?:public|private|protected|action)\\b)?\\s*${escapedWord}\\s*\\(`
        )
      );
      if (match) return new vscode.Location(document.uri, match.range);
    }

    return null;
  }
}

/** Registers the draftr definition provider. */
export function registerDefinitions(
  context: vscode.ExtensionContext
): vscode.Disposable {
  const provider = new DraftrDefinitionProvider();
  const disposable = vscode.languages.registerDefinitionProvider(
    'draftr',
    provider
  );
  context.subscriptions.push(disposable);
  return disposable;
}
