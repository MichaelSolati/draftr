import {type ArchitectureProject, type ParserDiagnostic} from '@draftr/core';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Code2,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Upload,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';

import {type DraftrFile, readDraftrFile} from '../../lib/files/draftrFile';
import {EntityInsertMenu} from '../shared/EntityInsertMenu';
import {CodeEditor} from './CodeEditor';

interface QuickTextEditorProps {
  value: string;
  onChange: (val: string) => void;
  project?: ArchitectureProject;
  diagnostics: ParserDiagnostic[];
  entityCount: {classes: number; ui: number; connections: number};
  onInsertSnippet?: (snippet: string) => void;
  /** Replaces the whole outline with an uploaded .draftr file. */
  onReplaceFile?: (file: DraftrFile) => void;
  highlightedEntity?: string | null;
  onSelectEntity?: (entityId: string) => void;
  isMinimized?: boolean;
  onToggleMinimize?: () => void;
}

export const QuickTextEditor: React.FC<QuickTextEditorProps> = ({
  value,
  onChange,
  project,
  diagnostics,
  entityCount,
  onInsertSnippet,
  onReplaceFile,
  highlightedEntity,
  isMinimized = false,
  onToggleMinimize,
}) => {
  const [isInsertOpen, setIsInsertOpen] = useState(false);
  const insertDropdownRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    try {
      setUploadError(null);
      const draftr = await readDraftrFile(file);
      if (confirm(`Replace the current outline with ${file.name}?`)) {
        onReplaceFile?.(draftr);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Failed to read the file.'
      );
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        insertDropdownRef.current &&
        !insertDropdownRef.current.contains(e.target as Node)
      ) {
        setIsInsertOpen(false);
      }
    };
    if (isInsertOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isInsertOpen]);

  const lines = useMemo(() => value.split('\n'), [value]);

  // Compute lines related to highlighted entity
  const highlightedLines = useMemo(() => {
    if (!highlightedEntity) return new Set<number>();
    const cleanId = highlightedEntity.replace(
      /^(entity-|func-|ui-|table-|api-|event-|state-)/,
      ''
    );
    const lineIndices = new Set<number>();
    let matching = false;
    let baseIndent = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      const indent = line.search(/\S/);

      // Check if this line starts the entity
      const declMatch = trimmed.match(
        /^(class|type|interface|function|ui|db|api|event|state)\s+([A-Za-z0-9_$/]+)/
      );
      if (declMatch) {
        const entityName = declMatch[2];
        if (entityName === cleanId) {
          matching = true;
          baseIndent = indent;
          lineIndices.add(i + 1);
          continue;
        } else if (matching && indent <= baseIndent) {
          matching = false;
        }
      }

      if (matching) {
        if (indent > baseIndent || trimmed === '') {
          lineIndices.add(i + 1);
        } else {
          matching = false;
        }
      }
    }
    return lineIndices;
  }, [highlightedEntity, lines]);

  return (
    <div className="h-full flex flex-col bg-card border-r border-border overflow-hidden">
      {/* Editor Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border bg-muted/40 text-xs shrink-0 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 font-medium text-foreground whitespace-nowrap">
            <Code2 className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="hidden sm:inline">Quick-Text Outline</span>
            <span className="sm:hidden">Outline</span>
          </div>

          {/* Insert Entity Dropdown */}
          {onInsertSnippet && (
            <div className="relative shrink-0" ref={insertDropdownRef}>
              <button
                type="button"
                onClick={() => setIsInsertOpen(prev => !prev)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border border-border bg-background hover:bg-muted text-foreground transition-colors shadow-sm whitespace-nowrap"
              >
                <Plus className="h-3 w-3 text-primary shrink-0" />
                <span>Insert Entity</span>
                <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
              </button>

              {isInsertOpen && (
                <div className="absolute left-0 top-full mt-1 w-52 rounded-lg border border-border bg-popover/95 backdrop-blur-md p-1.5 shadow-xl text-popover-foreground text-xs z-50 animate-in fade-in zoom-in-95 duration-100">
                  <EntityInsertMenu
                    onInsert={snippet => {
                      onInsertSnippet(snippet);
                      setIsInsertOpen(false);
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {onReplaceFile && (
            <>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                title="Replace the outline with a .draftr file"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border border-border bg-background hover:bg-muted text-foreground transition-colors shadow-sm whitespace-nowrap shrink-0"
              >
                <Upload className="h-3 w-3 text-primary shrink-0" />
                <span>Upload</span>
              </button>
              <input
                ref={fileInput}
                type="file"
                accept=".draftr"
                aria-label="Upload a draftr file"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleUpload(file);
                }}
              />
            </>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
          {diagnostics.length === 0 ? (
            <span className="flex items-center gap-1 text-[11px] text-emerald-500 font-medium">
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              <span>Valid Syntax</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[11px] text-amber-500 font-medium">
              <AlertCircle className="h-3 w-3 shrink-0" />
              <span>
                {diagnostics.length} diagnostic
                {diagnostics.length > 1 ? 's' : ''}
              </span>
            </span>
          )}
          {onToggleMinimize && (
            <button
              type="button"
              onClick={onToggleMinimize}
              title={
                isMinimized ? 'Expand Text Editor' : 'Minimize Text Editor'
              }
              className="hidden lg:inline-flex p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors ml-1"
            >
              {isMinimized ? (
                <PanelLeftOpen className="h-3.5 w-3.5" />
              ) : (
                <PanelLeftClose className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="flex items-center gap-1.5 border-b border-rose-500/20 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-600 dark:text-rose-400"
        >
          <AlertCircle className="h-3 w-3 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Unified Code Editor Surface */}
      <div className="flex-1 relative flex flex-col overflow-hidden bg-card">
        <CodeEditor
          value={value}
          onChange={onChange}
          project={project}
          diagnostics={diagnostics}
          highlightedLines={highlightedLines}
          showLineNumbers={true}
          showReferencedChips={false}
          showFooter={false}
          className="border-0 rounded-none bg-transparent"
          placeholder="class AuthService&#10;  public login(creds: Credentials): Session&#10;&#10;ui App&#10;  ui Header&#10;    bind AuthService"
        />
      </div>

      {/* Inline Diagnostics Console */}
      {diagnostics.length > 0 && (
        <div className="max-h-28 overflow-y-auto border-t border-border bg-amber-500/10 p-2 text-[11px] space-y-1">
          {diagnostics.map((diag, idx) => (
            <div
              key={`diag-${idx}`}
              className="flex items-start gap-1.5 text-amber-700 dark:text-amber-400"
            >
              <AlertCircle className="h-3 w-3 mt-0.5 shrink-0" />
              <span>
                <strong>Line {diag.line}:</strong> {diag.message}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-t border-border bg-muted/40 text-[11px] text-muted-foreground whitespace-nowrap shrink-0">
        <div className="flex items-center gap-3 overflow-x-auto">
          <span>{lines.length} lines</span>
          <span>{entityCount.classes} classes</span>
          <span>{entityCount.ui} UI nodes</span>
          <span>{entityCount.connections} wires</span>
        </div>
        <div className="hidden sm:block text-[10px] font-medium text-primary shrink-0">
          Indentation: 2 Spaces
        </div>
      </div>
    </div>
  );
};
