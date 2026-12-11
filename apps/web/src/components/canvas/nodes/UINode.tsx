import {type UIComponentSpec} from '@draftr/core';
import {Handle, type NodeProps, Position} from '@xyflow/react';
import {Layout, Link2} from 'lucide-react';
import React, {memo} from 'react';

interface UINodeData extends UIComponentSpec {
  isContainer?: boolean;
  isNested?: boolean;
}

/** Renders a UI component card or sub-flow container on the architecture canvas. */
export const UINode: React.FC<NodeProps> = memo(({data}) => {
  const spec = data as unknown as UINodeData;
  const isContainer = Boolean(spec.isContainer || spec.children?.length);
  const showParentLabel = Boolean(spec.parentId && !spec.isNested);
  const hasBoundServices = Boolean(
    spec.boundLogicEntities && spec.boundLogicEntities.length > 0
  );
  const hasBodyContent = showParentLabel || hasBoundServices;

  const containerClasses = isContainer
    ? 'h-full w-full border-dashed border-sky-500/50 bg-sky-950/10 dark:bg-sky-950/25'
    : spec.isNested
      ? 'w-full min-h-[64px] border-solid border-sky-500/40 bg-card/95'
      : 'min-w-[200px] min-h-[64px] border-dashed border-sky-500/40 bg-sky-950/10 dark:bg-sky-950/20';

  return (
    <div
      className={`rounded-lg border-2 text-card-foreground shadow-sm transition-shadow hover:shadow-md font-sans text-xs overflow-hidden backdrop-blur-sm ${containerClasses}`}
    >
      <div className="flex items-center justify-between border-b border-sky-500/20 bg-sky-500/10 px-3 py-2">
        <div className="flex items-center gap-1.5 font-semibold text-sky-600 dark:text-sky-400">
          <Layout className="h-3.5 w-3.5" />
          <span>{spec.name}</span>
        </div>
        <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-600 dark:text-sky-300 uppercase">
          UI
        </span>
      </div>

      {hasBodyContent && (
        <div className="p-3 space-y-2">
          {showParentLabel && spec.parentId && (
            <div className="text-[10px] text-muted-foreground flex items-center gap-1">
              <span>Child of:</span>
              <span className="font-semibold text-foreground">
                {spec.parentId.replace(/^ui-/, '')}
              </span>
            </div>
          )}

          {hasBoundServices && spec.boundLogicEntities && (
            <div>
              <div className="text-[10px] font-semibold text-muted-foreground uppercase mb-1 flex items-center gap-1">
                <Link2 className="h-3 w-3 text-sky-500" />
                <span>Bound Services</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {spec.boundLogicEntities.map((service, idx) => (
                  <span
                    key={`service-${idx}`}
                    className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-300"
                  >
                    {service}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !bg-sky-500 !border-2 !border-background"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !bg-sky-500 !border-2 !border-background"
      />
    </div>
  );
});

UINode.displayName = 'UINode';
