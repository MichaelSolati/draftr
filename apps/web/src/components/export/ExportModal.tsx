import {
  type ArchitectureProject,
  exportToMermaidClassDiagram,
  exportToMermaidERDiagram,
  exportToMermaidFlowchart,
} from '@draftr/core';
import {Check, Copy, Download, FileCode} from 'lucide-react';
import React, {useState} from 'react';

import {copyTextToClipboard, sanitizeFilename} from '../../lib/utils';
import {ModalShell} from '../shared/ModalShell';

export interface ExportModalProps {
  project: ArchitectureProject;
  isOpen: boolean;
  onClose: () => void;
}

type ExportTab = 'classDiagram' | 'erDiagram' | 'flowchart' | 'json';

const EXPORT_TABS: ReadonlyArray<{id: ExportTab; label: string}> = [
  {id: 'classDiagram', label: 'Class Diagram'},
  {id: 'erDiagram', label: 'ER Diagram (DB)'},
  {id: 'flowchart', label: 'System Flowchart'},
  {id: 'json', label: 'JSON AST Schema'},
];

function buildExportOutput(
  project: ArchitectureProject,
  tab: ExportTab
): {content: string; filename: string} {
  const baseName = sanitizeFilename(project.name);

  if (tab === 'classDiagram') {
    return {
      content: exportToMermaidClassDiagram(project),
      filename: `${baseName}-class-diagram.mmd`,
    };
  }
  if (tab === 'erDiagram') {
    return {
      content: exportToMermaidERDiagram(project),
      filename: `${baseName}-er-diagram.mmd`,
    };
  }
  if (tab === 'flowchart') {
    return {
      content: exportToMermaidFlowchart(project),
      filename: `${baseName}-flowchart.mmd`,
    };
  }

  return {
    content: JSON.stringify(
      {
        name: project.name,
        classes: project.classes,
        uiComponents: project.uiComponents,
        tables: project.tables ?? [],
        apiRoutes: project.apiRoutes ?? [],
        events: project.events ?? [],
        states: project.states ?? [],
        functions: project.functions ?? [],
        connections: project.connections,
      },
      null,
      2
    ),
    filename: `${baseName}-schema.json`,
  };
}

/** Modal dialog for copying and downloading Mermaid diagrams or JSON AST exports. */
export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ExportTab>('classDiagram');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const {content, filename} = buildExportOutput(project, activeTab);

  const handleCopy = async () => {
    if (await copyTextToClipboard(content)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ModalShell
      isOpen={isOpen}
      title="Export Architecture"
      icon={<FileCode className="h-4 w-4 text-primary" />}
      onClose={onClose}
    >
      <div className="flex border-b border-border bg-muted/20 px-5 pt-2 gap-2 text-xs overflow-x-auto">
        {EXPORT_TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`pb-2 px-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 p-5 overflow-y-auto">
        <pre className="rounded-lg border border-border bg-muted/30 p-4 font-mono text-xs text-foreground overflow-x-auto whitespace-pre leading-relaxed select-all">
          {content}
        </pre>
      </div>

      <div className="flex items-center justify-between border-t border-border px-5 py-3 bg-muted/20">
        <span className="text-xs text-muted-foreground">
          Multi-domain architecture exports for documentation &amp; AI agents
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-border bg-card hover:bg-accent text-foreground transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Code</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download File</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
