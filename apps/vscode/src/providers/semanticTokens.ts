import {
  getSemanticTokens,
  SEMANTIC_TOKEN_TYPES,
} from '@draftr/language-service';
import * as vscode from 'vscode';

const TOKEN_MODIFIERS = ['declaration', 'readonly', 'static'];
const legend = new vscode.SemanticTokensLegend(
  SEMANTIC_TOKEN_TYPES,
  TOKEN_MODIFIERS
);

/** Registers semantic token highlighting backed by `@draftr/language-service`. */
export function registerSemanticTokens(
  context: vscode.ExtensionContext
): vscode.Disposable {
  const disposable = vscode.languages.registerDocumentSemanticTokensProvider(
    {language: 'draftr'},
    {
      provideDocumentSemanticTokens(document: vscode.TextDocument) {
        const tokensBuilder = new vscode.SemanticTokensBuilder(legend);
        const semanticTokens = getSemanticTokens(document.getText());
        for (const token of semanticTokens) {
          tokensBuilder.push(
            token.line,
            token.startChar,
            token.length,
            token.tokenType,
            token.tokenModifiers || 0
          );
        }
        return tokensBuilder.build();
      },
    },
    legend
  );
  context.subscriptions.push(disposable);
  return disposable;
}
