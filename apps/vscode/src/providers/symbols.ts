import {parseOutline} from '@draftr/core';
import * as vscode from 'vscode';

import {escapeRegExp, findLineByRegex} from '../utils/project';

/** Provides hierarchical document outline symbols for all six draftr domains. */
export class DraftrDocumentSymbolProvider
  implements vscode.DocumentSymbolProvider
{
  provideDocumentSymbols(
    document: vscode.TextDocument
  ): vscode.ProviderResult<vscode.DocumentSymbol[]> {
    if (document.lineCount === 0) return [];

    const fallbackRange = document.lineAt(0).range;
    const findRange = (regex: RegExp): vscode.Range =>
      findLineByRegex(document, regex)?.range ?? fallbackRange;

    const project = parseOutline(document.getText());
    const symbols: vscode.DocumentSymbol[] = [];

    for (const cls of project.classes) {
      const isInterface = cls.kind === 'interface';
      const range = findRange(
        new RegExp(
          `^\\s*(?:abstract\\s+class|interface|class|type|function)\\s+${escapeRegExp(cls.name)}\\b`
        )
      );

      const detailParts: string[] = [];
      if (cls.superClass) detailParts.push(`extends ${cls.superClass}`);
      if (cls.interfaces?.length) {
        detailParts.push(`implements ${cls.interfaces.join(', ')}`);
      }

      const classSymbol = new vscode.DocumentSymbol(
        cls.name,
        detailParts.join(' ') || (isInterface ? 'interface' : 'class'),
        isInterface ? vscode.SymbolKind.Interface : vscode.SymbolKind.Class,
        range,
        range
      );

      for (const meth of cls.methods || []) {
        const methRange = findRange(
          new RegExp(
            `^\\s*(?:[+\\-#]|(?:public|private|protected)\\b)?\\s*${escapeRegExp(meth.name)}\\s*\\(`
          )
        );
        classSymbol.children.push(
          new vscode.DocumentSymbol(
            `${meth.name}()`,
            meth.returnType ? `: ${meth.returnType}` : '',
            vscode.SymbolKind.Method,
            methRange,
            methRange
          )
        );
      }

      for (const prop of cls.properties || []) {
        const propRange = findRange(
          new RegExp(
            `^\\s*(?:[+\\-#]|(?:public|private|protected)\\b)?\\s*${escapeRegExp(prop.name)}\\s*\\??:`
          )
        );
        classSymbol.children.push(
          new vscode.DocumentSymbol(
            prop.name,
            `: ${prop.type}`,
            vscode.SymbolKind.Property,
            propRange,
            propRange
          )
        );
      }

      symbols.push(classSymbol);
    }

    for (const ui of project.uiComponents) {
      const range = findRange(
        new RegExp(`^\\s*ui\\s+${escapeRegExp(ui.name)}\\b`)
      );
      symbols.push(
        new vscode.DocumentSymbol(
          ui.name,
          ui.boundLogicEntities?.length
            ? `binds ${ui.boundLogicEntities.join(', ')}`
            : 'UI component',
          vscode.SymbolKind.Module,
          range,
          range
        )
      );
    }

    for (const tbl of project.tables || []) {
      const range = findRange(
        new RegExp(`^\\s*(?:db|table)\\s+${escapeRegExp(tbl.name)}\\b`)
      );
      const tblSymbol = new vscode.DocumentSymbol(
        tbl.name,
        'Table',
        vscode.SymbolKind.Struct,
        range,
        range
      );

      for (const col of tbl.columns || []) {
        const colRange = findRange(
          new RegExp(
            `^\\s*(?:[+\\-#]|(?:pk|fk|unique|nullable|index|default)\\s+)*${escapeRegExp(col.name)}\\b`
          )
        );
        const colDetail = [
          col.type,
          col.isPrimary ? 'pk' : '',
          col.isForeignKey ? 'fk' : '',
        ]
          .filter(Boolean)
          .join(' ');
        tblSymbol.children.push(
          new vscode.DocumentSymbol(
            col.name,
            `: ${colDetail}`,
            vscode.SymbolKind.Field,
            colRange,
            colRange
          )
        );
      }

      symbols.push(tblSymbol);
    }

    for (const api of project.apiRoutes || []) {
      const range = findRange(
        new RegExp(`^\\s*api\\s+${escapeRegExp(api.path)}(?:\\s|$)`)
      );
      const apiSymbol = new vscode.DocumentSymbol(
        api.path,
        'API route',
        vscode.SymbolKind.Interface,
        range,
        range
      );

      for (const ep of api.endpoints || []) {
        const epRange = findRange(
          new RegExp(`^\\s*[+\\-#]?\\s*${escapeRegExp(ep.method)}\\s+`)
        );
        const handlerStr = ep.targetHandler
          ? `-> ${ep.targetHandler.targetClass}.${ep.targetHandler.targetMethod}`
          : '';
        apiSymbol.children.push(
          new vscode.DocumentSymbol(
            `${ep.method} ${ep.name}`,
            handlerStr,
            vscode.SymbolKind.Operator,
            epRange,
            epRange
          )
        );
      }

      symbols.push(apiSymbol);
    }

    for (const ev of project.events || []) {
      const range = findRange(
        new RegExp(`^\\s*event\\s+${escapeRegExp(ev.name)}\\b`)
      );
      symbols.push(
        new vscode.DocumentSymbol(
          ev.name,
          ev.payloadType ? `(${ev.payloadType})` : 'Event',
          vscode.SymbolKind.Event,
          range,
          range
        )
      );
    }

    for (const st of project.states || []) {
      const range = findRange(
        new RegExp(`^\\s*state\\s+${escapeRegExp(st.name)}\\b`)
      );
      const stateSymbol = new vscode.DocumentSymbol(
        st.name,
        'State slice',
        vscode.SymbolKind.Namespace,
        range,
        range
      );

      for (const field of st.fields || []) {
        const fieldRange = findRange(
          new RegExp(
            `^\\s*(?:[+\\-#]|(?:get|action)\\s+)*${escapeRegExp(field.name)}\\b`
          )
        );
        stateSymbol.children.push(
          new vscode.DocumentSymbol(
            field.name,
            `: ${field.type}`,
            vscode.SymbolKind.Field,
            fieldRange,
            fieldRange
          )
        );
      }

      symbols.push(stateSymbol);
    }

    return symbols;
  }
}

/** Registers the draftr document symbol provider. */
export function registerSymbols(
  context: vscode.ExtensionContext
): vscode.Disposable {
  const provider = new DraftrDocumentSymbolProvider();
  const disposable = vscode.languages.registerDocumentSymbolProvider(
    'draftr',
    provider
  );
  context.subscriptions.push(disposable);
  return disposable;
}
