import {
  AlertCircle,
  Check,
  FolderGit2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';

import {type DraftrFile, readDraftrFile} from '../../lib/files/draftrFile';
import {useFileDrop} from '../../lib/files/useFileDrop';
import {deleteProject, listProjects} from '../../lib/storage/db';
import {ModalShell} from '../shared/ModalShell';

export interface ProjectModalProps {
  isOpen: boolean;
  activeProjectId: string;
  onClose: () => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string) => void;
  /** Creates a project from an uploaded or dropped .draftr file. */
  onImportProject?: (file: DraftrFile) => void;
}

/** Modal for listing, switching, creating, and deleting IndexedDB-backed projects. */
export const ProjectModal: React.FC<ProjectModalProps> = ({
  isOpen,
  activeProjectId,
  onClose,
  onSelectProject,
  onCreateProject,
  onImportProject,
}) => {
  const [projects, setProjects] = useState<
    Array<{id: string; name: string; updatedAt: number}>
  >([]);
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      try {
        setErrorMessage(null);
        onImportProject?.(await readDraftrFile(file));
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Failed to read the file.'
        );
      }
    },
    [onImportProject]
  );

  const {isDragging, dropProps} = useFileDrop(file => void handleFile(file));

  const loadList = useCallback(async () => {
    try {
      setErrorMessage(null);
      const list = await listProjects();
      setProjects(list);
    } catch {
      setErrorMessage('Failed to load projects.');
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      void loadList();
    }
  }, [isOpen, loadList]);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProjectName.trim();
    if (!trimmed) return;
    onCreateProject(trimmed);
    setNewProjectName('');
    setIsCreating(false);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this project?')) {
      return;
    }
    try {
      setErrorMessage(null);
      await deleteProject(id);
      await loadList();
    } catch {
      setErrorMessage('Failed to delete project.');
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      title="Switch Project"
      icon={<FolderGit2 className="h-4 w-4 text-primary" />}
      maxWidthClass="max-w-md"
      maxHeightClass="max-h-[80vh]"
      onClose={onClose}
    >
      <div className="p-5 flex-1 overflow-y-auto space-y-4">
        {errorMessage && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div
          {...dropProps}
          className={`rounded-lg border border-dashed p-3 space-y-2 transition-colors ${
            isDragging ? 'border-primary bg-primary/5' : 'border-border'
          }`}
        >
          {!isCreating ? (
            <>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(true)}
                  className="flex-1 py-2 px-3 border border-border hover:border-primary/50 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create New Project</span>
                </button>
                {onImportProject && (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="flex-1 py-2 px-3 border border-border hover:border-primary/50 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload .draftr</span>
                  </button>
                )}
              </div>
              {onImportProject && (
                <div className="text-center text-[11px] text-muted-foreground">
                  or drop a .draftr file here
                </div>
              )}
            </>
          ) : (
            <form onSubmit={handleCreate} className="space-y-2">
              <input
                type="text"
                autoFocus
                value={newProjectName}
                onChange={e => setNewProjectName(e.target.value)}
                placeholder="Project Name (e.g. Payment Gateway)"
                className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 bg-primary text-primary-foreground rounded-md text-xs font-medium hover:bg-primary/90"
                >
                  Create
                </button>
              </div>
            </form>
          )}
          <input
            ref={fileInput}
            type="file"
            accept=".draftr"
            aria-label="Choose a draftr file"
            className="hidden"
            onChange={e => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void handleFile(file);
            }}
          />
        </div>

        <div className="space-y-1.5">
          {projects.map(p => {
            const isActive = p.id === activeProjectId;
            return (
              <div
                key={p.id}
                onClick={() => {
                  onSelectProject(p.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                  isActive
                    ? 'border-primary bg-primary/5 font-semibold text-primary'
                    : 'border-border hover:bg-muted/50 text-foreground'
                }`}
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  {isActive ? (
                    <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  ) : (
                    <div className="h-3.5 w-3.5" />
                  )}
                  <div className="truncate">
                    <div>{p.name}</div>
                    <div className="text-[10px] text-muted-foreground font-normal">
                      Updated {new Date(p.updatedAt).toLocaleTimeString()}
                    </div>
                  </div>
                </div>

                {projects.length > 1 && (
                  <button
                    type="button"
                    onClick={e => void handleDelete(p.id, e)}
                    title="Delete project"
                    className="p-1 rounded text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </ModalShell>
  );
};
