import {lintArchitecture} from '@draftr/core';
import * as vscode from 'vscode';

import {
  escapeRegExp,
  findLineByRegex,
  findMemberLineInBlock,
  parseProjectFromText,
} from '../utils/project';

function mapSeverity(
  severity: 'error' | 'warning' | 'info'
): vscode.DiagnosticSeverity {
  if (severity === 'error') return vscode.DiagnosticSeverity.Error;
  if (severity === 'warning') return vscode.DiagnosticSeverity.Warning;
  return vscode.DiagnosticSeverity.Information;
}

function locateAffectedEntityLine(
  document: vscode.TextDocument,
  affectedEntityId?: string
): number {
  if (!affectedEntityId) return 0;

  const targetEntity = affectedEntityId.replace(
    /^(entity-|ui-|table-|api-|event-|state-)/,
    ''
  );
  if (!targetEntity) return 0;

  const declRegex = new RegExp(
    `^\\s*(?:abstract\\s+class|class|interface|type|function|ui|db|table|api|event|state)\\s+${escapeRegExp(targetEntity)}\\b`
  );
  const declMatch = findLineByRegex(document, declRegex);
  if (declMatch) return declMatch.lineIdx;

  for (let i = 0; i < document.lineCount; i++) {
    if (document.lineAt(i).text.includes(targetEntity)) {
      return i;
    }
  }
  return 0;
}

/** Computes syntax and architectural lint diagnostics for a draftr document. */
export function computeDiagnostics(
  document: vscode.TextDocument
): vscode.Diagnostic[] {
  if (document.languageId !== 'draftr' || document.lineCount === 0) {
    return [];
  }

  const {project, diagnostics: parseDiagnostics} = parseProjectFromText(
    document.getText(),
    document.fileName
  );
  const issues = lintArchitecture(project);
  const diagnostics: vscode.Diagnostic[] = [];

  for (const diag of parseDiagnostics) {
    const lineIdx = Math.min(
      Math.max(0, diag.line - 1),
      document.lineCount - 1
    );
    const range = document.lineAt(lineIdx).range;
    const item = new vscode.Diagnostic(
      range,
      `[syntax] ${diag.message}`,
      mapSeverity(diag.severity)
    );
    item.source = 'draftr';
    diagnostics.push(item);
  }

  for (const issue of issues) {
    let lineIdx = locateAffectedEntityLine(document, issue.affectedEntityId);

    if (issue.id.startsWith('cycle-')) {
      const parts = issue.id.split('-');
      const neighbor = parts.length >= 3 ? parts[2] : '';
      lineIdx = findMemberLineInBlock(document, lineIdx, neighbor);
    } else if (issue.id.startsWith('ui-db-leak-')) {
      const parts = issue.id.split('-');
      const bound = parts.length >= 5 ? parts[4] : '';
      lineIdx = findMemberLineInBlock(document, lineIdx, bound);
    }

    const range = document.lineAt(lineIdx).range;
    const item = new vscode.Diagnostic(
      range,
      `[${issue.id}] ${issue.title}: ${issue.description}`,
      mapSeverity(issue.severity)
    );
    item.source = 'draftr';
    item.code = issue.id;
    diagnostics.push(item);
  }

  return diagnostics;
}

/** Registers live diagnostics for opened, changed, and closed draftr documents. */
export function registerDiagnostics(
  context: vscode.ExtensionContext
): vscode.DiagnosticCollection {
  const diagnosticCollection =
    vscode.languages.createDiagnosticCollection('draftr');
  context.subscriptions.push(diagnosticCollection);

  const validate = (doc: vscode.TextDocument) => {
    diagnosticCollection.set(doc.uri, computeDiagnostics(doc));
  };

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(validate),
    vscode.workspace.onDidChangeTextDocument(event => validate(event.document)),
    vscode.workspace.onDidCloseTextDocument(doc =>
      diagnosticCollection.delete(doc.uri)
    )
  );

  if (vscode.window.activeTextEditor) {
    validate(vscode.window.activeTextEditor.document);
  }

  return diagnosticCollection;
}
