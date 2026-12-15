import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Palette,
  Terminal,
  X,
} from 'lucide-react';
import React, {useState} from 'react';

import {copyTextToClipboard} from '../../lib/utils';

export interface SyntaxDocPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertSnippet?: (snippet: string) => void;
}

interface SectionItem {
  title: string;
  desc: string;
  code: string;
}

const SYNTAX_SECTIONS: readonly SectionItem[] = [
  {
    title: 'Level 1: Object Declarations',
    desc: 'Declare root entities with "class", "abstract class", "interface", "type", "db", "api", "ui", "event", "state", and "function".',
    code: 'class OrderService\n\ninterface PaymentGateway\n\ndb Orders\n\nfunction calculateTax(amount: number): number',
  },
  {
    title: 'Level 2: Member Definitions & Defaults',
    desc: 'Members default to "public" visibility and "void" return types. Supports optional fields with "?" and union types with "|".',
    code: 'class UserService\n  getUser(id: string): User\n  avatarUrl?: string\n  status: "active" | "inactive"\n  private hashPassword(raw: string): string',
  },
  {
    title: 'Level 3: Invocations & Verbs',
    desc: 'Connect components using verbs: "call" (method, "::function", or "Api VERB /path"), "emit" (event/ui), "dispatch" (state), "query"/"mutate" (db), and "render" (ui). A bare "call x" calls a method of the same class.',
    code: 'function formatMoney(value: number): string\n\nclass OrderService\n  checkout(cart: Cart): Order\n    call ::formatMoney\n    call PaymentService.charge(cart.total)\n    query Inventory.findBySku(cart.sku)\n    dispatch CartStore.reset()\n    emit OrderPlaced(cart.id)',
  },
  {
    title: 'Polymorphism & Contracts',
    desc: 'Inherit base implementations with "extends" and satisfy interface contracts with "implements".',
    code: 'interface Repository\n  findById(id: string): object\n  save(item: object): void\n\nabstract class BaseService\n  log(msg: string): void\n\nclass SqlService extends BaseService implements Repository\n  findById(id: string): object\n  save(item: object): void',
  },
  {
    title: 'Database Tables & Constraints',
    desc: 'Declare tables with "db <Name>" and columns with prefix modifiers: "pk", "fk", "unique", "nullable", "index", and "default". Foreign keys directly reference the target type.',
    code: 'db Users\n  pk id: uuid\n  unique email: string\n  nullable nickname?: string\n\ndb Orders\n  pk id: uuid\n  fk user_id: Users.id\n  default status: string',
  },
  {
    title: 'REST API Routes',
    desc: 'Define endpoints using HTTP verbs (GET, POST, PUT, DELETE, PATCH). Name the handler with an indented "call Service.method" under each endpoint. Other entities call an endpoint with "call Api VERB /path". Wrap path parameters in braces, like /{id}.',
    code: 'api /api/v1/orders\n  POST /checkout(OrderPayload): OrderResponse\n    call OrderService.checkout\n  GET /list(): Order[]\n  GET /{id}(string): Order\n    call OrderService.findOrder',
  },
  {
    title: 'UI Components & Composition',
    desc: 'Declare UI trees with "prop", "emit", and "render". The payload block is omitted on "render" for clean component trees.',
    code: 'ui AppLayout\n  prop title: string\n  prop sidebarVisible?: boolean\n  emit logout: void\n  render ui.NavigationSidebar\n  bind AuthService',
  },
  {
    title: 'State Store Slices',
    desc: 'Define client state slices with standard state properties, computed accessors ("get"), and actions ("action").',
    code: 'state CartStore\n  items: CartItem[]\n  get total: number\n  action addItem(item: CartItem): void\n  action reset(): void',
  },
];

/** Renders a monospace draftr snippet inside a preformatted container. */
export const HighlightedCodeSnippet: React.FC<{code: string}> = ({code}) => {
  return (
    <pre className="text-[10px] sm:text-[11px] leading-relaxed font-mono p-2.5 rounded-md bg-zinc-950 dark:bg-zinc-900 border border-zinc-800 dark:border-zinc-700 text-zinc-100 overflow-x-auto">
      <code>{code}</code>
    </pre>
  );
};

/** Side drawer displaying the draftr DSL reference with copy and insert actions. */
export const SyntaxDocPanel: React.FC<SyntaxDocPanelProps> = ({
  isOpen,
  onClose,
  onInsertSnippet,
}) => {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleCopy = async (code: string, idx: number) => {
    if (await copyTextToClipboard(code)) {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-black/40 z-30 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fixed inset-y-0 right-0 w-full max-w-[380px] lg:static lg:w-96 lg:max-w-none h-full border-l border-border bg-card flex flex-col z-40 lg:z-30 shadow-xl transition-all duration-300 shrink-0 select-none">
        <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">
              DSL Syntax &amp; Calling Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Close syntax guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3 bg-primary/5 border-b border-primary/20 text-xs space-y-2.5">
          <div className="font-semibold text-primary flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5" />
            <span>3-Level Hierarchy (2-Space Indents)</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            The draftr DSL uses a strict 3-tier hierarchy:
            <br />
            <strong>Level 1 (0 sp):</strong> Entities (<code>class</code>,{' '}
            <code>ui</code>, <code>db</code>, <code>api</code>,{' '}
            <code>event</code>, <code>state</code>)
            <br />
            <strong>Level 2 (2 sp):</strong> Methods &amp; Properties (
            <code>public</code>, <code>private</code>, <code>protected</code>;
            shortcuts <code>+ </code>, <code>- </code>, <code># </code>)
            <br />
            <strong>Level 3 (4 sp):</strong> Invocations &amp; Calls (
            <code>call</code>, <code>query</code>, <code>mutate</code>,{' '}
            <code>dispatch</code>, <code>emit</code>, <code>render</code>)
          </p>

          <div className="pt-1 border-t border-border/50">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground mb-1.5">
              <Palette className="h-3 w-3" />
              <span>Syntax Color Coding</span>
            </div>
            <div className="flex flex-wrap gap-1 text-[10px]">
              <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold border border-amber-500/20">
                Amber: Keyword
              </span>
              <span className="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 font-semibold border border-purple-500/20">
                Purple: Action/Call
              </span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/20">
                Emerald: Modifier
              </span>
              <span className="px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-600 dark:text-violet-300 font-semibold border border-violet-500/20">
                Violet: Entity Type
              </span>
              <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 font-semibold border border-sky-500/20">
                Sky: Method/Primitive
              </span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {SYNTAX_SECTIONS.map((sec, idx) => (
            <div
              key={`sec-${idx}`}
              className="rounded-lg border border-border bg-muted/20 p-3 space-y-2 hover:border-primary/40 transition-colors"
            >
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>{sec.title}</span>
              </div>

              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {sec.desc}
              </p>

              <div className="relative group">
                <HighlightedCodeSnippet code={sec.code} />

                <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => void handleCopy(sec.code, idx)}
                    title="Copy snippet"
                    className="p-1 rounded bg-muted/80 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shadow-sm"
                  >
                    {copiedIdx === idx ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                  {onInsertSnippet && (
                    <button
                      type="button"
                      onClick={() => onInsertSnippet('\n' + sec.code + '\n')}
                      title="Insert into outline"
                      className="px-1.5 py-0.5 rounded bg-primary text-primary-foreground text-[10px] font-medium hover:bg-primary/90 transition-colors flex items-center gap-0.5 shadow-sm"
                    >
                      <span>Insert</span>
                      <ArrowRight className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="px-4 py-2.5 border-t border-border bg-muted/30 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Need deeper details?</span>
          <a
            href="https://michaelsolati.github.io/draftr/docs/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            <span>Full documentation</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </aside>
    </>
  );
};
