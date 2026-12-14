import {readFileSync} from 'node:fs';

import {
  type ArchitectureLintIssue,
  type ArchitectureProject,
  exportToMermaidClassDiagram,
  exportToMermaidERDiagram,
  exportToMermaidFlowchart,
  lintArchitecture,
  parseOutline,
  type ParserDiagnostic,
} from '@draftr/core';

export interface Analysis {
  ok: boolean;
  diagnostics: ParserDiagnostic[];
  architectureIssues: ArchitectureLintIssue[];
  project: ArchitectureProject;
}

/** Reads a spec from a file path, or from stdin when `source` is `-`. */
export function readSpec(source: string): string {
  return readFileSync(source === '-' ? 0 : source, 'utf8');
}

/** Parses and lints draftr outline text. `ok` is false when any error remains. */
export function analyze(text: string): Analysis {
  const {diagnostics, ...parsed} = parseOutline(text);
  const project: ArchitectureProject = {
    id: 'cli',
    name: 'draftr',
    rawOutlineText: text,
    ...parsed,
    createdAt: 0,
    updatedAt: 0,
  };
  const architectureIssues = lintArchitecture(project);
  const ok = ![...diagnostics, ...architectureIssues].some(
    d => d.severity === 'error'
  );
  return {ok, diagnostics, architectureIssues, project};
}

export const MERMAID_FORMATS = {
  'mermaid-class': exportToMermaidClassDiagram,
  'mermaid-er': exportToMermaidERDiagram,
  'mermaid-flow': exportToMermaidFlowchart,
};
