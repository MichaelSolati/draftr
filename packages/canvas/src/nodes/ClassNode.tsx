import {
  type ArchitectureProject,
  type ClassSpec,
  type Visibility,
} from '@draftr/core';
import {extractReferencedItems} from '@draftr/language-service';
import {Handle, type NodeProps, Position} from '@xyflow/react';
import {Box, Check, Edit3, Lock, Shield, Unlock, X} from 'lucide-react';
import React, {memo, useMemo, useState} from 'react';

import {ReferencedChips} from '../ReferencedChips';

export interface InlineClassEditorProps {
  value: string;
  onChange: (value: string) => void;
  project?: ArchitectureProject;
  onSave: () => void;
  onCancel: () => void;
}

function renderVisibilityIcon(visibility: Visibility) {
  switch (visibility) {
    case 'private':
      return <Lock className="h-3 w-3 text-rose-500 inline mr-1" />;
    case 'protected':
      return <Shield className="h-3 w-3 text-amber-500 inline mr-1" />;
    case 'public':
    default:
      return <Unlock className="h-3 w-3 text-emerald-500 inline mr-1" />;
  }
}

function visibilityKeyword(visibility: Visibility): string {
  if (visibility === 'private') return 'private';
  if (visibility === 'protected') return 'protected';
  return 'public';
}

/** Reconstructs a draftr class outline snippet when raw source text is unavailable. */
export function buildFallbackClassSnippet(spec: ClassSpec): string {
  const kindPrefix =
    spec.kind === 'abstract'
      ? 'abstract class'
      : spec.kind === 'interface'
        ? 'interface'
        : 'class';
  const extendsPart = spec.superClass ? ` extends ${spec.superClass}` : '';
  const implementsPart =
    spec.interfaces && spec.interfaces.length > 0
      ? ` implements ${spec.interfaces.join(', ')}`
      : '';
  const lines = [`${kindPrefix} ${spec.name}${extendsPart}${implementsPart}`];

  spec.properties?.forEach(p => {
    lines.push(`  ${visibilityKeyword(p.visibility)} ${p.name}: ${p.type}`);
  });
  spec.methods?.forEach(m => {
    const callsStr =
      m.calls && m.calls.length > 0
        ? ` -> ${m.calls[0].targetClass}.${m.calls[0].targetMethod}`
        : '';
    lines.push(
      `  ${visibilityKeyword(m.visibility)} ${m.name}(): ${m.returnType}${callsStr}`
    );
  });

  return lines.join('\n');
}

interface MemberRow {
  name: string;
  visibility: Visibility;
  typeLabel: string;
  isMethod: boolean;
}

interface ClassMemberSectionProps {
  title: string;
  totalCount: number;
  emptyLabel: string;
  rows: MemberRow[];
  isOpen: boolean;
  onToggle: () => void;
  containerClassName: string;
  listClassName: string;
  typeClassName: string;
  ownerName: string;
}

const ClassMemberSection: React.FC<ClassMemberSectionProps> = ({
  title,
  totalCount,
  emptyLabel,
  rows,
  isOpen,
  onToggle,
  containerClassName,
  listClassName,
  typeClassName,
  ownerName,
}) => (
  <div className={containerClassName}>
    <div
      onClick={onToggle}
      className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground uppercase mb-1 cursor-pointer select-none hover:text-foreground"
    >
      <span>
        {title} ({rows.length}/{totalCount})
      </span>
      <span>{isOpen ? '▾' : '▸'}</span>
    </div>
    {isOpen && (
      <div className={listClassName}>
        {rows.length === 0 ? (
          <div className="text-[10px] text-muted-foreground italic py-0.5">
            {emptyLabel}
          </div>
        ) : (
          rows.map((row, idx) => (
            <div
              key={`${row.name}-${idx}`}
              className="relative group flex items-center justify-between text-muted-foreground font-mono py-0.5 px-1 rounded hover:bg-muted/30 transition-colors"
            >
              <Handle
                type="target"
                position={Position.Left}
                id={row.name}
                className="!h-2 !w-2 !bg-sky-500 !border-2 !border-background shadow-sm"
                style={{left: -5}}
                title={`Target: ${ownerName}.${row.name}${row.isMethod ? '()' : ''}`}
              />
              <div className="flex items-center truncate mr-2">
                {renderVisibilityIcon(row.visibility)}
                <span
                  className={`text-foreground truncate ${row.isMethod ? 'font-medium' : ''}`}
                >
                  {row.name}
                </span>
                {row.isMethod && (
                  <span className="text-muted-foreground/70">()</span>
                )}
              </div>
              <span className={`text-[11px] shrink-0 ${typeClassName}`}>
                {row.typeLabel}
              </span>
              <Handle
                type="source"
                position={Position.Right}
                id={row.name}
                className="!h-2 !w-2 !bg-sky-500 !border-2 !border-background shadow-sm"
                style={{right: -5}}
                title={`Source: ${ownerName}.${row.name}${row.isMethod ? '()' : ''}`}
              />
            </div>
          ))
        )}
      </div>
    )}
  </div>
);

interface ClassNodeData extends ClassSpec {
  rawSnippet?: string;
  project?: ArchitectureProject;
  onSelectEntity?: (entityId: string) => void;
  onUpdateText?: (className: string, newSnippet: string) => void;
  renderInlineEditor?: (props: InlineClassEditorProps) => React.ReactNode;
}

/** Custom XYFlow node rendering a class, abstract class, or interface with member handles. */
export const ClassNode: React.FC<NodeProps> = memo(({data}) => {
  const spec = data as unknown as ClassNodeData;
  const [filterQuery, setFilterQuery] = useState('');
  const [isPropsOpen, setIsPropsOpen] = useState(true);
  const [isMethodsOpen, setIsMethodsOpen] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState('');

  const canEdit = Boolean(spec.renderInlineEditor && spec.onUpdateText);

  const resolvedSnippet = useMemo(
    () => spec.rawSnippet || buildFallbackClassSnippet(spec),
    [spec]
  );

  const handleStartEdit = (e: React.MouseEvent) => {
    if (!canEdit) return;
    e.stopPropagation();
    setEditText(resolvedSnippet);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    spec.onUpdateText?.(spec.name, editText.trim());
    setIsEditing(false);
  };

  const handleCancelEdit = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsEditing(false);
  };

  const query = filterQuery.toLowerCase().trim();

  const referencedItems = useMemo(
    () => extractReferencedItems(resolvedSnippet, spec.project),
    [resolvedSnippet, spec.project]
  );

  const filteredProperties = useMemo<MemberRow[]>(() => {
    const props = spec.properties || [];
    const matching = query
      ? props.filter(
          p =>
            p.name.toLowerCase().includes(query) ||
            p.type.toLowerCase().includes(query)
        )
      : props;
    return matching.map(p => ({
      name: p.name,
      visibility: p.visibility,
      typeLabel: p.type,
      isMethod: false,
    }));
  }, [spec.properties, query]);

  const filteredMethods = useMemo<MemberRow[]>(() => {
    const methods = spec.methods || [];
    const matching = query
      ? methods.filter(
          m =>
            m.name.toLowerCase().includes(query) ||
            m.returnType.toLowerCase().includes(query)
        )
      : methods;
    return matching.map(m => ({
      name: m.name,
      visibility: m.visibility,
      typeLabel: m.returnType,
      isMethod: true,
    }));
  }, [spec.methods, query]);

  const hiddenHandleNames = useMemo(() => {
    const visibleNames = new Set<string>();
    if (!isEditing) {
      if (isPropsOpen) {
        filteredProperties.forEach(p => visibleNames.add(p.name));
      }
      if (isMethodsOpen) {
        filteredMethods.forEach(m => visibleNames.add(m.name));
      }
    }
    const allNames = [
      ...(spec.properties || []).map(p => p.name),
      ...(spec.methods || []).map(m => m.name),
    ];
    return Array.from(new Set(allNames)).filter(n => !visibleNames.has(n));
  }, [
    isEditing,
    isPropsOpen,
    isMethodsOpen,
    filteredProperties,
    filteredMethods,
    spec.properties,
    spec.methods,
  ]);

  const hasItems =
    (spec.properties && spec.properties.length > 0) ||
    (spec.methods && spec.methods.length > 0);

  return (
    <div
      onDoubleClick={canEdit && !isEditing ? handleStartEdit : undefined}
      className={`relative min-w-[280px] max-w-[380px] rounded-lg border border-border bg-card text-card-foreground shadow-md transition-shadow hover:shadow-lg font-sans text-xs overflow-visible ${
        isEditing ? 'z-50 ring-2 ring-primary/40' : ''
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !bg-primary/50 !border-2 !border-background"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !bg-primary/50 !border-2 !border-background"
      />
      {hiddenHandleNames.map(name => (
        <React.Fragment key={`hidden-handle-${name}`}>
          <Handle
            type="target"
            position={Position.Left}
            id={name}
            className="!opacity-0 !pointer-events-none"
          />
          <Handle
            type="source"
            position={Position.Right}
            id={name}
            className="!opacity-0 !pointer-events-none"
          />
        </React.Fragment>
      ))}

      <div className="flex items-center justify-between border-b border-border bg-muted/60 px-3 py-2 rounded-t-lg">
        <div className="flex items-center gap-1.5 font-semibold text-foreground truncate">
          <Box className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="truncate">{spec.name}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {canEdit &&
            (!isEditing ? (
              <button
                type="button"
                onClick={handleStartEdit}
                title="Edit outline text for this class"
                className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors nodrag"
              >
                <Edit3 className="h-3 w-3" />
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  title="Save changes (Ctrl+Enter)"
                  className="p-1 rounded bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors nodrag"
                >
                  <Check className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  title="Cancel editing (Esc)"
                  className="p-1 rounded bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-colors nodrag"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase ${
              spec.kind === 'interface'
                ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                : spec.kind === 'abstract'
                  ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                  : 'bg-primary/10 text-primary'
            }`}
          >
            {spec.kind || 'class'}
          </span>
        </div>
      </div>

      {!isEditing &&
        (spec.superClass ||
          (spec.interfaces && spec.interfaces.length > 0)) && (
          <div className="flex flex-wrap items-center gap-2 px-3 py-1 bg-muted/40 border-b border-border text-[10px] font-mono">
            {spec.superClass && (
              <span className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
                <span className="text-muted-foreground font-normal">
                  extends
                </span>
                <span>{spec.superClass}</span>
              </span>
            )}
            {spec.interfaces && spec.interfaces.length > 0 && (
              <span className="flex items-center gap-1 text-cyan-600 dark:text-cyan-400 font-medium">
                <span className="text-muted-foreground font-normal">
                  implements
                </span>
                <span>{spec.interfaces.join(', ')}</span>
              </span>
            )}
          </div>
        )}

      {!isEditing && referencedItems.length > 0 && (
        <div className="px-2.5 py-1 border-b border-border/40 bg-muted/20">
          <ReferencedChips
            items={referencedItems}
            onSelectEntity={spec.onSelectEntity}
          />
        </div>
      )}

      {isEditing && spec.renderInlineEditor ? (
        <div
          onKeyDownCapture={e => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              handleSaveEdit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              handleCancelEdit();
            }
          }}
          className="p-2 bg-background font-mono text-[11px] space-y-1.5 nodrag overflow-visible relative"
        >
          <div className="border border-primary/40 rounded overflow-visible relative">
            {spec.renderInlineEditor({
              value: editText,
              onChange: setEditText,
              project: spec.project,
              onSave: handleSaveEdit,
              onCancel: handleCancelEdit,
            })}
          </div>
          <div className="flex items-center justify-between text-[10px] text-muted-foreground px-1">
            <span>Ctrl+Enter to save, Esc to cancel</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-2 py-0.5 rounded border border-border hover:bg-muted text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-2 py-0.5 rounded bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {hasItems && (
            <div className="px-2 py-1.5 border-b border-border/40 bg-muted/20">
              <input
                type="text"
                value={filterQuery}
                onChange={e => setFilterQuery(e.target.value)}
                placeholder="Filter members..."
                className="w-full text-[11px] px-2 py-0.5 rounded border border-border/60 bg-background text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary nodrag"
              />
            </div>
          )}

          {spec.properties && spec.properties.length > 0 && (
            <ClassMemberSection
              title="Properties"
              totalCount={spec.properties.length}
              emptyLabel="No matching properties"
              rows={filteredProperties}
              isOpen={isPropsOpen}
              onToggle={() => setIsPropsOpen(prev => !prev)}
              containerClassName="border-b border-border/60 px-3 py-1.5 bg-background/40"
              listClassName="space-y-1"
              typeClassName="text-muted-foreground/80"
              ownerName={spec.name}
            />
          )}

          {spec.methods && spec.methods.length > 0 && (
            <ClassMemberSection
              title="Methods"
              totalCount={spec.methods.length}
              emptyLabel="No matching methods"
              rows={filteredMethods}
              isOpen={isMethodsOpen}
              onToggle={() => setIsMethodsOpen(prev => !prev)}
              containerClassName="px-3 py-1.5 bg-background/70 rounded-b-lg"
              listClassName="space-y-1.5"
              typeClassName="text-primary/80"
              ownerName={spec.name}
            />
          )}
        </>
      )}
    </div>
  );
});

ClassNode.displayName = 'ClassNode';
