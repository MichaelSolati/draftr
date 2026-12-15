import {
  Box,
  Database,
  Globe,
  Layers,
  Layout,
  SquareFunction,
  Zap,
} from 'lucide-react';
import React from 'react';

interface EntityTemplate {
  label: string;
  description: string;
  icon: React.ReactNode;
  buildSnippet: (suffix: string) => string;
}

const ENTITY_TEMPLATES: readonly EntityTemplate[] = [
  {
    label: 'Class / Service',
    description: 'Logic & methods',
    icon: <Box className="h-3.5 w-3.5 text-purple-500" />,
    buildSnippet: suffix =>
      `\nclass Service_${suffix}\n  public execute(): void\n`,
  },
  {
    label: 'Function',
    description: 'Standalone procedure',
    icon: <SquareFunction className="h-3.5 w-3.5 text-indigo-500" />,
    buildSnippet: suffix => `\nfunction run_${suffix}(): void\n`,
  },
  {
    label: 'Database Table',
    description: 'Columns, PK, FK',
    icon: <Database className="h-3.5 w-3.5 text-emerald-500" />,
    buildSnippet: suffix =>
      `\ndb Table_${suffix}\n  pk id: uuid\n  name: string\n`,
  },
  {
    label: 'REST API Route',
    description: 'Endpoints & handlers',
    icon: <Globe className="h-3.5 w-3.5 text-amber-500" />,
    buildSnippet: suffix =>
      `\napi /api/v1/resource_${suffix}\n  GET /list(): Item[]\n`,
  },
  {
    label: 'UI Component',
    description: 'DOM hierarchy & binds',
    icon: <Layout className="h-3.5 w-3.5 text-sky-500" />,
    buildSnippet: suffix => `\nui View_${suffix}\n  ui Content\n`,
  },
  {
    label: 'Event Stream',
    description: 'Pub/sub messaging',
    icon: <Zap className="h-3.5 w-3.5 text-violet-500" />,
    buildSnippet: suffix => `\nevent Event_${suffix}(Payload)\n`,
  },
  {
    label: 'State Slice',
    description: 'Client state store',
    icon: <Layers className="h-3.5 w-3.5 text-cyan-500" />,
    buildSnippet: suffix =>
      `\nstate State_${suffix}\n  data: Record<string, any>\n`,
  },
];

export interface EntityInsertMenuProps {
  onInsert: (snippet: string) => void;
}

export const EntityInsertMenu: React.FC<EntityInsertMenuProps> = ({
  onInsert,
}) => {
  return (
    <>
      <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/50 mb-1">
        Insert Entity
      </div>
      {ENTITY_TEMPLATES.map(template => (
        <button
          key={template.label}
          type="button"
          onClick={() => {
            const suffix = Date.now().toString().slice(-4);
            onInsert(template.buildSnippet(suffix));
          }}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-accent hover:text-accent-foreground text-left transition-colors"
        >
          {template.icon}
          <div className="flex flex-col">
            <span className="font-medium">{template.label}</span>
            <span className="text-[10px] text-muted-foreground">
              {template.description}
            </span>
          </div>
        </button>
      ))}
    </>
  );
};
