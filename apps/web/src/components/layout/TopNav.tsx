import {
  BookOpen,
  ChevronDown,
  Command,
  FileCode,
  FolderGit2,
  HelpCircle,
  Layers,
  Send,
} from 'lucide-react';
import React from 'react';

import {version as APP_VERSION} from '../../../package.json';
import {ThemeToggle} from '../theme/ThemeToggle';

const DOCS_URL = 'https://michaelsolati.github.io/draftr/docs/';
const RELEASE_URL = `https://github.com/MichaelSolati/draftr/releases/tag/v${APP_VERSION}`;

export interface TopNavProps {
  projectName: string;
  onOpenProjectModal: () => void;
  onOpenExportModal: () => void;
  onOpenAgentModal: () => void;
  onOpenPalette: () => void;
  onToggleSyntaxDocs?: () => void;
  isSyntaxDocsOpen?: boolean;
}

/** Top navigation bar with project switching, quick actions, export, and agent handoff controls. */
export const TopNav: React.FC<TopNavProps> = ({
  projectName,
  onOpenProjectModal,
  onOpenExportModal,
  onOpenAgentModal,
  onOpenPalette,
  onToggleSyntaxDocs,
  isSyntaxDocsOpen = false,
}) => {
  return (
    <header className="h-12 border-b border-border bg-card text-card-foreground px-2.5 sm:px-4 flex items-center justify-between gap-2 shrink-0 select-none z-30">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <div className="flex items-center gap-2 font-bold text-sm text-foreground shrink-0">
          <div className="h-7 w-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <Layers className="h-4 w-4" />
          </div>
          <span className="hidden sm:inline">draftr</span>
          <a
            href={RELEASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={`Release v${APP_VERSION}`}
            className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium text-muted-foreground bg-muted/60 border border-border hover:text-foreground hover:bg-muted transition-colors"
          >
            v{APP_VERSION}
          </a>
        </div>

        <div className="h-4 w-[1px] bg-border shrink-0" />

        <button
          type="button"
          onClick={onOpenProjectModal}
          title={projectName}
          className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md text-xs font-medium border border-border bg-background hover:bg-muted text-foreground transition-colors whitespace-nowrap min-w-0"
        >
          <FolderGit2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="max-w-[100px] sm:max-w-[160px] truncate">
            {projectName}
          </span>
          <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenPalette}
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-muted-foreground border border-border bg-muted/30 hover:bg-muted hover:text-foreground transition-colors whitespace-nowrap shrink-0"
        >
          <Command className="h-3 w-3 shrink-0" />
          <span>Quick Actions</span>
          <kbd className="px-1 py-0.2 text-[9px] bg-background border border-border rounded">
            ⌘K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenExportModal}
          title="Export Architecture"
          aria-label="Export"
          className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium border border-border bg-background hover:bg-muted text-foreground transition-colors whitespace-nowrap shrink-0"
        >
          <FileCode className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="hidden md:inline">Export</span>
        </button>

        <button
          type="button"
          onClick={onOpenAgentModal}
          title="Send to Agent"
          aria-label="Send to Agent"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm whitespace-nowrap shrink-0"
        >
          <Send className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">Send to Agent</span>
        </button>

        {onToggleSyntaxDocs && (
          <button
            type="button"
            onClick={onToggleSyntaxDocs}
            title="Toggle DSL Syntax & Calling Guide"
            aria-label="Syntax Guide"
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              isSyntaxDocsOpen
                ? 'bg-primary/10 border-primary/40 text-primary'
                : 'border-border bg-background hover:bg-muted text-foreground'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden xl:inline">Syntax Guide</span>
          </button>
        )}

        <a
          href={DOCS_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Open full draftr documentation"
          aria-label="Docs"
          className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium border border-border bg-background hover:bg-muted text-foreground transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="hidden xl:inline">Docs</span>
        </a>

        <div className="h-4 w-[1px] bg-border mx-0.5 sm:mx-1 shrink-0" />

        <ThemeToggle />
      </div>
    </header>
  );
};
