import {ArchitectureCanvas, type InlineClassEditorProps} from '@draftr/canvas';
import {type ArchitectureProject} from '@draftr/core';
import {Code2, Network, PanelLeftOpen} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useState} from 'react';

import {AgentHandoffModal} from './components/agent/AgentHandoffModal';
import {CodeEditor} from './components/editor/CodeEditor';
import {QuickTextEditor} from './components/editor/QuickTextEditor';
import {ExportModal} from './components/export/ExportModal';
import {SyntaxDocPanel} from './components/layout/SyntaxDocPanel';
import {TopNav} from './components/layout/TopNav';
import {CommandPalette} from './components/palette/CommandPalette';
import {EntityInsertMenu} from './components/shared/EntityInsertMenu';
import {ErrorBoundary} from './components/shared/ErrorBoundary';
import {ThemeProvider, useTheme} from './components/theme/ThemeProvider';
import {ProjectModal} from './components/workspace/ProjectModal';
import {type DraftrFile, readDraftrFile} from './lib/files/draftrFile';
import {useFileDrop} from './lib/files/useFileDrop';
import {saveProject} from './lib/storage/db';
import {useProjectStore} from './lib/store/useProjectStore';

const STARTER_OUTLINE =
  'class MainService\n  public start(): void\n\nui App\n  bind MainService\n';

/**
 * Main workspace shell connecting the Zustand project store to the outline
 * editor, XYFlow canvas, navigation bar, and workspace modals.
 */
export const AppContent: React.FC = () => {
  const {
    project,
    diagnostics,
    architectureIssues,
    selectedEntityId,
    loadProject,
    setText,
    replaceText,
    insertSnippet,
    updateEntityText,
    connectWire,
    setNodePosition,
    setNodePositions,
    setSelectedEntityId,
    isEditorMinimized,
    setIsEditorMinimized,
    isSyntaxDocsOpen,
    setIsSyntaxDocsOpen,
    isPaletteOpen,
    setIsPaletteOpen,
    isExportOpen,
    setIsExportOpen,
    isAgentHandoffOpen,
    setIsAgentHandoffOpen,
    isProjectOpen,
    setIsProjectOpen,
  } = useProjectStore();

  const [fitViewTrigger, setFitViewTrigger] = useState(0);
  const [mobilePane, setMobilePane] = useState<'editor' | 'canvas'>('editor');
  const {resolvedTheme} = useTheme();

  const renderInlineEditor = useCallback(
    (editorProps: InlineClassEditorProps) => (
      <CodeEditor
        value={editorProps.value}
        onChange={editorProps.onChange}
        project={editorProps.project}
        showLineNumbers={false}
        showReferencedChips={false}
        showFooter={false}
        autoFocus={true}
        minRows={5}
        onSave={editorProps.onSave}
        onCancel={editorProps.onCancel}
        placeholder="class Name&#10;  public method(): void"
      />
    ),
    []
  );

  const renderContextMenu = useCallback(
    (onInsert: (snippet: string) => void) => (
      <EntityInsertMenu onInsert={onInsert} />
    ),
    []
  );

  useEffect(() => {
    void loadProject();

    const handleHashChange = () => {
      void loadProject();
    };
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, [loadProject]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setIsPaletteOpen]);

  const handleSelectProject = useCallback(
    async (id: string) => {
      await loadProject(id);
      setSelectedEntityId(null);
    },
    [loadProject, setSelectedEntityId]
  );

  const handleCreateProject = useCallback(
    async (name: string, outline = STARTER_OUTLINE) => {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `proj-${Date.now()}`;
      const newProj: ArchitectureProject = {
        id,
        name,
        rawOutlineText: outline,
        classes: [],
        uiComponents: [],
        tables: [],
        apiRoutes: [],
        events: [],
        states: [],
        connections: [],
        nodePositions: {},
        updatedAt: Date.now(),
        createdAt: Date.now(),
      };
      try {
        await saveProject(newProj);
        await loadProject(id);
        setSelectedEntityId(null);
        setIsProjectOpen(false);
      } catch (err) {
        console.error('Failed to create project:', err);
      }
    },
    [loadProject, setSelectedEntityId, setIsProjectOpen]
  );

  const handleReplaceProject = useCallback(
    (file: DraftrFile) => {
      replaceText(file.text);
      setSelectedEntityId(null);
      setFitViewTrigger(prev => prev + 1);
    },
    [replaceText, setSelectedEntityId]
  );

  const [dropError, setDropError] = useState<string | null>(null);
  const {isDragging, dropProps} = useFileDrop(file => {
    setDropError(null);
    readDraftrFile(file)
      .then(({name, text}) => handleCreateProject(name, text))
      .catch(err =>
        setDropError(
          err instanceof Error ? err.message : 'Failed to read the file.'
        )
      );
  });

  const combinedDiagnostics = useMemo(() => {
    const diags = [...diagnostics];
    architectureIssues.forEach(issue => {
      diags.push({
        line: 1,
        message: `[Architecture Rule] ${issue.title}: ${issue.description}`,
        severity: issue.severity,
      });
    });
    return diags;
  }, [diagnostics, architectureIssues]);

  return (
    <div
      {...dropProps}
      className="h-[100dvh] w-screen flex flex-col bg-background text-foreground overflow-hidden"
    >
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="rounded-xl border-2 border-dashed border-primary px-8 py-6 text-sm font-medium">
            Drop a .draftr file to create a new project
          </div>
        </div>
      )}
      {dropError && (
        <div
          role="alert"
          onClick={() => setDropError(null)}
          className="fixed top-14 left-1/2 z-[60] -translate-x-1/2 cursor-pointer rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400"
        >
          {dropError}
        </div>
      )}
      <TopNav
        projectName={project.name}
        onOpenProjectModal={() => setIsProjectOpen(true)}
        onOpenExportModal={() => setIsExportOpen(true)}
        onOpenAgentModal={() => setIsAgentHandoffOpen(true)}
        onOpenPalette={() => setIsPaletteOpen(true)}
        isSyntaxDocsOpen={isSyntaxDocsOpen}
        onToggleSyntaxDocs={() => setIsSyntaxDocsOpen(prev => !prev)}
      />

      <div
        role="tablist"
        aria-label="Workspace view"
        className="flex lg:hidden items-center gap-1 px-2.5 py-1.5 border-b border-border bg-muted/30 shrink-0 select-none"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'editor'}
          onClick={() => {
            setMobilePane('editor');
            if (isEditorMinimized) setIsEditorMinimized(false);
          }}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-medium transition-colors ${
            mobilePane === 'editor'
              ? 'bg-background text-foreground shadow-sm border border-border'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>Outline</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'canvas'}
          onClick={() => {
            setMobilePane('canvas');
            requestAnimationFrame(() => setFitViewTrigger(prev => prev + 1));
          }}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-medium transition-colors ${
            mobilePane === 'canvas'
              ? 'bg-background text-foreground shadow-sm border border-border'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Network className="h-3.5 w-3.5" />
          <span>Canvas</span>
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden relative min-h-0">
        {isEditorMinimized ? (
          <div className="hidden lg:flex w-10 h-full border-r border-border bg-card flex-col items-center py-3 shrink-0 select-none">
            <button
              type="button"
              onClick={() => setIsEditorMinimized(false)}
              title="Expand Outline Editor"
              className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
            <div className="mt-8 text-[11px] font-medium text-muted-foreground tracking-wider uppercase [writing-mode:vertical-lr] rotate-180">
              Outline Editor
            </div>
          </div>
        ) : (
          <div
            className={`${
              mobilePane === 'editor' ? 'flex w-full' : 'hidden'
            } lg:flex lg:w-[42%] lg:min-w-[320px] lg:max-w-[600px] h-full shrink-0 transition-all duration-300`}
          >
            <div className="w-full h-full">
              <QuickTextEditor
                value={project.rawOutlineText}
                onChange={setText}
                project={project}
                diagnostics={combinedDiagnostics}
                onInsertSnippet={insertSnippet}
                onReplaceFile={handleReplaceProject}
                highlightedEntity={selectedEntityId}
                onSelectEntity={setSelectedEntityId}
                isMinimized={isEditorMinimized}
                onToggleMinimize={() => setIsEditorMinimized(true)}
                entityCount={{
                  classes: project.classes.length,
                  ui: project.uiComponents.length,
                  connections: project.connections.length,
                }}
              />
            </div>
          </div>
        )}

        <div
          className={`${
            mobilePane === 'canvas' ? 'flex w-full' : 'hidden'
          } lg:flex flex-1 h-full overflow-hidden`}
        >
          <ArchitectureCanvas
            project={project}
            theme={resolvedTheme}
            onConnectWire={connectWire}
            onNodeDragStop={setNodePosition}
            onAutoLayout={setNodePositions}
            onSelectEntity={setSelectedEntityId}
            onUpdateEntityText={updateEntityText}
            onInsertSnippet={insertSnippet}
            renderInlineEditor={renderInlineEditor}
            renderContextMenu={renderContextMenu}
            selectedEntityId={selectedEntityId}
            fitViewTrigger={fitViewTrigger}
          />
        </div>

        <SyntaxDocPanel
          isOpen={isSyntaxDocsOpen}
          onClose={() => setIsSyntaxDocsOpen(false)}
          onInsertSnippet={insertSnippet}
        />
      </div>

      <ExportModal
        project={project}
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />

      <AgentHandoffModal
        project={project}
        isOpen={isAgentHandoffOpen}
        onClose={() => setIsAgentHandoffOpen(false)}
      />

      <ProjectModal
        isOpen={isProjectOpen}
        activeProjectId={project.id}
        onClose={() => setIsProjectOpen(false)}
        onSelectProject={id => void handleSelectProject(id)}
        onCreateProject={name => void handleCreateProject(name)}
        onImportProject={file => void handleCreateProject(file.name, file.text)}
      />

      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onInsertSnippet={insertSnippet}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenAgent={() => setIsAgentHandoffOpen(true)}
        onOpenProjects={() => setIsProjectOpen(true)}
        onFitView={() => setFitViewTrigger(prev => prev + 1)}
      />
    </div>
  );
};

/** Root draftr web application wrapped in theme context and an error boundary. */
export default function App(): React.ReactElement {
  return (
    <ThemeProvider defaultTheme="system">
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
    </ThemeProvider>
  );
}
