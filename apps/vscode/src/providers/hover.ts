import {parseOutline} from '@draftr/core';
import * as vscode from 'vscode';

/** Provides Markdown hover summaries for draftr entities across all domains. */
export class DraftrHoverProvider implements vscode.HoverProvider {
  provideHover(
    document: vscode.TextDocument,
    position: vscode.Position
  ): vscode.ProviderResult<vscode.Hover> {
    const wordRange = document.getWordRangeAtPosition(
      position,
      /[A-Za-z0-9_$]+/
    );
    if (!wordRange) return null;

    const word = document.getText(wordRange);
    const project = parseOutline(document.getText());

    const matchedClass = project.classes.find(c => c.name === word);
    if (matchedClass) {
      const typeLabel =
        matchedClass.kind === 'interface'
          ? 'interface'
          : matchedClass.kind === 'abstract'
            ? 'abstract class'
            : matchedClass.kind === 'type'
              ? 'type'
              : 'class';

      const md = new vscode.MarkdownString();
      md.appendCodeblock(`${typeLabel} ${matchedClass.name}`, 'typescript');

      const details: string[] = [];
      if (matchedClass.superClass) {
        details.push(`- **Extends**: \`${matchedClass.superClass}\``);
      }
      if (matchedClass.interfaces?.length) {
        details.push(
          `- **Implements**: ${matchedClass.interfaces.map(i => `\`${i}\``).join(', ')}`
        );
      }
      if (matchedClass.methods?.length) {
        details.push(`- **Methods**: ${matchedClass.methods.length}`);
      }
      if (matchedClass.properties?.length) {
        details.push(`- **Properties**: ${matchedClass.properties.length}`);
      }
      if (details.length > 0) {
        md.appendMarkdown(`\n${details.join('\n')}`);
      }

      return new vscode.Hover(md, wordRange);
    }

    const matchedTable = (project.tables || []).find(t => t.name === word);
    if (matchedTable) {
      const md = new vscode.MarkdownString();
      md.appendCodeblock(`db ${matchedTable.name}`, 'sql');
      const cols = matchedTable.columns
        .map(
          c =>
            `- \`${c.name}: ${c.type}\`${c.isPrimary ? ' *(PK)*' : ''}${c.isForeignKey ? ' *(FK)*' : ''}`
        )
        .join('\n');
      md.appendMarkdown(
        `\n**Columns (${matchedTable.columns.length}):**\n${cols}`
      );
      return new vscode.Hover(md, wordRange);
    }

    const matchedUI = project.uiComponents.find(u => u.name === word);
    if (matchedUI) {
      const md = new vscode.MarkdownString();
      md.appendCodeblock(`ui ${matchedUI.name}`, 'typescript');
      const details: string[] = [];
      if (matchedUI.parentId) {
        details.push(
          `- **Parent**: \`${matchedUI.parentId.replace(/^ui-/, '')}\``
        );
      }
      if (matchedUI.boundLogicEntities?.length) {
        details.push(
          `- **Bound services**: ${matchedUI.boundLogicEntities.map(s => `\`${s}\``).join(', ')}`
        );
      }
      if (matchedUI.renderedComponents?.length) {
        details.push(
          `- **Renders**: ${matchedUI.renderedComponents.map(r => `\`${r}\``).join(', ')}`
        );
      }
      if (details.length > 0) {
        md.appendMarkdown(`\n${details.join('\n')}`);
      }
      return new vscode.Hover(md, wordRange);
    }

    const matchedEvent = (project.events || []).find(e => e.name === word);
    if (matchedEvent) {
      const md = new vscode.MarkdownString();
      const payload = matchedEvent.payloadType
        ? `(${matchedEvent.payloadType})`
        : '';
      md.appendCodeblock(`event ${matchedEvent.name}${payload}`, 'typescript');
      return new vscode.Hover(md, wordRange);
    }

    const matchedState = (project.states || []).find(s => s.name === word);
    if (matchedState) {
      const md = new vscode.MarkdownString();
      md.appendCodeblock(`state ${matchedState.name}`, 'typescript');
      if (matchedState.fields.length > 0) {
        const fields = matchedState.fields
          .map(f => `- \`${f.name}: ${f.type}\``)
          .join('\n');
        md.appendMarkdown(
          `\n**Fields (${matchedState.fields.length}):**\n${fields}`
        );
      }
      return new vscode.Hover(md, wordRange);
    }

    return null;
  }
}

/** Registers the draftr hover provider. */
export function registerHover(
  context: vscode.ExtensionContext
): vscode.Disposable {
  const provider = new DraftrHoverProvider();
  const disposable = vscode.languages.registerHoverProvider('draftr', provider);
  context.subscriptions.push(disposable);
  return disposable;
}
