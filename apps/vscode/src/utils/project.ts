import {
  type ArchitectureProject,
  parseOutline,
  type ParserDiagnostic,
} from '@draftr/core';
import type * as vscode from 'vscode';

/** Parses draftr source text once into a project model and syntax diagnostics. */
export function parseProjectFromText(
  text: string,
  fileName = 'active-spec.draftr'
): {project: ArchitectureProject; diagnostics: ParserDiagnostic[]} {
  const result = parseOutline(text);
  const now = Date.now();
  return {
    project: {
      id: 'active-spec',
      name: fileName,
      rawOutlineText: text,
      classes: result.classes,
      uiComponents: result.uiComponents,
      tables: result.tables,
      apiRoutes: result.apiRoutes,
      events: result.events,
      states: result.states,
      functions: result.functions,
      connections: result.connections,
      updatedAt: now,
      createdAt: now,
    },
    diagnostics: result.diagnostics,
  };
}

/** Parses draftr source text into an `ArchitectureProject` snapshot. */
export function createProjectFromText(
  text: string,
  fileName = 'active-spec.draftr'
): ArchitectureProject {
  return parseProjectFromText(text, fileName).project;
}

/** Escapes regular expression metacharacters in an entity name or route path. */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Finds the first line matching `regex` in `document`, or `null` if unmatched. */
export function findLineByRegex(
  document: vscode.TextDocument,
  regex: RegExp
): {lineIdx: number; range: vscode.Range} | null {
  for (let i = 0; i < document.lineCount; i++) {
    const line = document.lineAt(i);
    if (regex.test(line.text)) {
      return {lineIdx: i, range: line.range};
    }
  }
  return null;
}

/**
 * Searches indented lines inside the declaration block starting at `startLine`
 * for `needle`, stopping at the next column-0 declaration.
 */
export function findMemberLineInBlock(
  document: vscode.TextDocument,
  startLine: number,
  needle: string
): number {
  if (!needle) return startLine;

  for (let i = startLine + 1; i < document.lineCount; i++) {
    const rawLine = document.lineAt(i).text;
    if (
      rawLine.trim() &&
      !rawLine.startsWith(' ') &&
      !rawLine.startsWith('\t')
    ) {
      break;
    }
    if (rawLine.includes(needle)) {
      return i;
    }
  }
  return startLine;
}
