import {type FunctionSpec} from '@draftr/core';
import {Handle, type NodeProps, Position} from '@xyflow/react';
import {SquareFunction} from 'lucide-react';
import React, {memo} from 'react';

export const FunctionNode: React.FC<NodeProps> = memo(({data}) => {
  const spec = data as unknown as FunctionSpec;
  const params = spec.parameters.map(p => `${p.name}: ${p.type}`).join(', ');

  return (
    <div className="relative min-w-[200px] rounded-lg border border-indigo-500/40 bg-card text-card-foreground shadow-md transition-shadow hover:shadow-lg font-sans text-xs overflow-visible">
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !bg-indigo-500/50 !border-2 !border-background"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !bg-indigo-500/50 !border-2 !border-background"
      />

      <div className="flex items-center justify-between gap-3 border-b border-indigo-500/20 bg-indigo-500/10 px-3 py-2 rounded-t-lg">
        <div className="flex min-w-0 items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400">
          <SquareFunction className="h-3.5 w-3.5" />
          <span className="truncate">{spec.name}</span>
        </div>
        <span className="shrink-0 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase">
          Function
        </span>
      </div>

      <div className="p-2 bg-background/50 font-mono text-[11px] rounded-b-lg">
        <span className="text-foreground">
          ({params}){' '}
          <span className="text-muted-foreground">: {spec.returnType}</span>
        </span>
      </div>
    </div>
  );
});

FunctionNode.displayName = 'FunctionNode';
