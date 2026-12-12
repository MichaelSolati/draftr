import {describe, expect, it, vi} from 'vitest';
import * as vscode from 'vscode';

import {
  createProjectFromText,
  escapeRegExp,
  findLineByRegex,
  findMemberLineInBlock,
} from '../utils/project';
import {DraftrCodeActionProvider, registerCodeActions} from './codeActions';
import {DraftrCompletionItemProvider, registerCompletions} from './completions';
import {DraftrDefinitionProvider, registerDefinitions} from './definitions';
import {computeDiagnostics, registerDiagnostics} from './diagnostics';
import {DraftrHoverProvider, registerHover} from './hover';
import {registerSemanticTokens} from './semanticTokens';
import {DraftrDocumentSymbolProvider, registerSymbols} from './symbols';

vi.mock('vscode', () => {
  class Position {
    constructor(
      public line: number,
      public character: number
    ) {}
  }
  class Range {
    constructor(
      public start: Position,
      public end: Position
    ) {}
  }
  class Location {
    constructor(
      public uri: unknown,
      public range: Range
    ) {}
  }
  class Diagnostic {
    source?: string;
    code?: string;
    constructor(
      public range: Range,
      public message: string,
      public severity: number
    ) {}
  }
  class CompletionItem {
    range?: unknown;
    filterText?: string;
    kind?: number;
    insertText?: string;
    detail?: string;
    constructor(public label: string) {}
  }
  class DocumentSymbol {
    children: DocumentSymbol[] = [];
    constructor(
      public name: string,
      public detail: string,
      public kind: number,
      public range: Range,
      public selectionRange: Range
    ) {}
  }
  class MarkdownString {
    value = '';
    appendCodeblock(code: string, lang?: string) {
      this.value += `\`\`\`${lang || ''}\n${code}\n\`\`\`\n`;
      return this;
    }
    appendMarkdown(text: string) {
      this.value += text;
      return this;
    }
  }
  class Hover {
    public contents: MarkdownString[];
    constructor(
      contents: MarkdownString | MarkdownString[],
      public range?: Range
    ) {
      this.contents = Array.isArray(contents) ? contents : [contents];
    }
  }
  class CodeAction {
    diagnostics?: Diagnostic[];
    isPreferred?: boolean;
    edit?: WorkspaceEdit;
    constructor(
      public title: string,
      public kind?: string
    ) {}
  }
  class WorkspaceEdit {
    edits: Array<{uri: unknown; range: Range; newText: string}> = [];
    replace(uri: unknown, range: Range, newText: string) {
      this.edits.push({uri, range, newText});
    }
  }
  class SemanticTokensLegend {
    constructor(
      public tokenTypes: string[],
      public tokenModifiers: string[]
    ) {}
  }
  class SemanticTokensBuilder {
    private data: number[] = [];
    push(
      line: number,
      char: number,
      length: number,
      tokenType: number,
      tokenModifiers: number
    ) {
      this.data.push(line, char, length, tokenType, tokenModifiers);
    }
    build() {
      return {data: this.data};
    }
  }

  return {
    Position,
    Range,
    Location,
    Diagnostic,
    CompletionItem,
    DocumentSymbol,
    MarkdownString,
    Hover,
    CodeAction,
    WorkspaceEdit,
    SemanticTokensLegend,
    SemanticTokensBuilder,
    DiagnosticSeverity: {Error: 0, Warning: 1, Information: 2, Hint: 3},
    CompletionItemKind: {
      Method: 1,
      Class: 6,
      Keyword: 13,
      Struct: 21,
      TypeParameter: 24,
    },
    SymbolKind: {
      Module: 1,
      Namespace: 2,
      Class: 4,
      Method: 5,
      Property: 6,
      Field: 7,
      Interface: 10,
      Struct: 22,
      Event: 23,
      Operator: 24,
    },
    CodeActionKind: {QuickFix: 'quickfix'},
    languages: {
      createDiagnosticCollection: vi.fn(() => ({
        set: vi.fn(),
        delete: vi.fn(),
        dispose: vi.fn(),
      })),
      registerCompletionItemProvider: vi.fn(() => ({dispose: vi.fn()})),
      registerDefinitionProvider: vi.fn(() => ({dispose: vi.fn()})),
      registerHoverProvider: vi.fn(() => ({dispose: vi.fn()})),
      registerDocumentSymbolProvider: vi.fn(() => ({dispose: vi.fn()})),
      registerCodeActionsProvider: vi.fn(() => ({dispose: vi.fn()})),
      registerDocumentSemanticTokensProvider: vi.fn(() => ({dispose: vi.fn()})),
    },
    workspace: {
      onDidOpenTextDocument: vi.fn(() => ({dispose: vi.fn()})),
      onDidChangeTextDocument: vi.fn(() => ({dispose: vi.fn()})),
      onDidCloseTextDocument: vi.fn(() => ({dispose: vi.fn()})),
    },
    window: {
      activeTextEditor: undefined as
        | {document: vscode.TextDocument}
        | undefined,
    },
  };
});

function createMockDocument(
  content: string,
  languageId = 'draftr',
  withOffsetAt = true
): vscode.TextDocument {
  const lines = content === '' ? [] : content.split('\n');
  return {
    languageId,
    fileName: 'test.draftr',
    uri: {toString: () => 'file:///test.draftr'},
    lineCount: lines.length,
    getText: (range?: vscode.Range) => {
      if (!range) return content;
      const lineText = lines[range.start.line] ?? '';
      return lineText.slice(range.start.character, range.end.character);
    },
    lineAt: (lineIdx: number) => {
      const text = lines[lineIdx] ?? '';
      return {
        text,
        range: new vscode.Range(
          new vscode.Position(lineIdx, 0),
          new vscode.Position(lineIdx, text.length)
        ),
      };
    },
    getWordRangeAtPosition: (position: vscode.Position, regex?: RegExp) => {
      const line = lines[position.line] ?? '';
      const pattern = new RegExp(regex?.source ?? '[A-Za-z0-9_$]+', 'g');
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(line)) !== null) {
        const start = match.index;
        const end = start + match[0].length;
        if (position.character >= start && position.character <= end) {
          return new vscode.Range(
            new vscode.Position(position.line, start),
            new vscode.Position(position.line, end)
          );
        }
      }
      return undefined;
    },
    ...(withOffsetAt
      ? {
          offsetAt: (position: vscode.Position) =>
            lines.slice(0, position.line).join('\n').length +
            (position.line > 0 ? 1 : 0) +
            position.character,
        }
      : {}),
  } as unknown as vscode.TextDocument;
}

describe('VS Code project helpers and language providers', () => {
  describe('utils/project', () => {
    it('builds project snapshots, escapes regex chars, and searches blocks safely', () => {
      const project = createProjectFromText(
        'class OrderService\n  public run(): void'
      );
      expect(project.classes).toHaveLength(1);
      expect(escapeRegExp('/api/v1/users/:id$1')).toBe('/api/v1/users/:id\\$1');

      const doc = createMockDocument(
        'class A\n  public run(): void\n    call B.go()\nclass B\n  public go(): void'
      );
      expect(findLineByRegex(doc, /^class B\b/)?.lineIdx).toBe(3);
      expect(findLineByRegex(doc, /^class Missing\b/)).toBeNull();
      expect(findMemberLineInBlock(doc, 0, 'B.go')).toBe(2);
      expect(findMemberLineInBlock(doc, 0, 'NotInA')).toBe(0);
      expect(findMemberLineInBlock(doc, 0, '')).toBe(0);
    });
  });

  describe('computeDiagnostics and registerDiagnostics', () => {
    it('returns empty diagnostics for non-draftr or empty documents', () => {
      expect(
        computeDiagnostics(createMockDocument('class A', 'typescript'))
      ).toEqual([]);
      expect(computeDiagnostics(createMockDocument('', 'draftr'))).toEqual([]);
    });

    it('reports syntax errors, cycles, and ui-db-leak diagnostics on offending lines', () => {
      const cycleDoc = createMockDocument(`class Alpha
  public run(): void
    call Beta.run()

class Beta
  public run(): void
    call Alpha.run()

db UsersDB
  pk id: uuid

ui Dashboard
  binds UsersDB`);

      const diagnostics = computeDiagnostics(cycleDoc);
      const codes = diagnostics.map(d => d.code);
      expect(
        codes.some(c => typeof c === 'string' && c.startsWith('cycle-'))
      ).toBe(true);
      expect(
        codes.some(c => typeof c === 'string' && c.startsWith('ui-db-leak-'))
      ).toBe(true);

      const leakDiag = diagnostics.find(
        d => typeof d.code === 'string' && d.code.startsWith('ui-db-leak-')
      );
      expect(leakDiag?.range.start.line).toBe(12);
      expect(leakDiag?.source).toBe('draftr');
    });

    it('validates active editor and hooks workspace document listeners', () => {
      const doc = createMockDocument(
        'class ValidService\n  public run(): void'
      );
      (
        vscode.window as unknown as {
          activeTextEditor?: {document: vscode.TextDocument};
        }
      ).activeTextEditor = {document: doc};

      const subscriptions: vscode.Disposable[] = [];
      const collection = registerDiagnostics({
        subscriptions,
      } as unknown as vscode.ExtensionContext);

      expect(collection.set).toHaveBeenCalledWith(doc.uri, []);
      expect(subscriptions.length).toBeGreaterThanOrEqual(4);
      (
        vscode.window as unknown as {
          activeTextEditor?: {document: vscode.TextDocument};
        }
      ).activeTextEditor = undefined;
    });
  });

  describe('DraftrCompletionItemProvider', () => {
    it('suggests classes, methods, tables, types, and keywords with replacement ranges', () => {
      const provider = new DraftrCompletionItemProvider();
      const doc = createMockDocument(
        'class OrderService\n  public process(): void\n    call Order',
        'draftr',
        false
      );

      const items = provider.provideCompletionItems(
        doc,
        new vscode.Position(2, 14)
      ) as vscode.CompletionItem[];

      expect(items.length).toBeGreaterThan(0);
      expect(items.some(i => i.label === 'OrderService')).toBe(true);

      const rootDoc = createMockDocument('class A\n  + ', 'draftr', true);
      const memberItems = provider.provideCompletionItems(
        rootDoc,
        new vscode.Position(1, 4)
      ) as vscode.CompletionItem[];
      expect(Array.isArray(memberItems)).toBe(true);
    });
  });

  describe('DraftrDefinitionProvider', () => {
    const fullDoc = createMockDocument(`interface Payable
  charge(): boolean

class OrderService implements Payable
  public process(): void
    call PaymentService.charge()
    emit OrderPlaced

class PaymentService
  public charge(): boolean

db OrdersDB
  pk id: uuid

ui Button

ui CheckoutView
  binds OrderService
  render ui.Button

event OrderPlaced(OrderEvent)

state CartStore
  items: string[]`);

    it('navigates to class, table, UI, event, state, and dotted method declarations', () => {
      const provider = new DraftrDefinitionProvider();

      const classLoc = provider.provideDefinition(
        fullDoc,
        new vscode.Position(17, 10)
      ) as vscode.Location;
      expect(classLoc.range.start.line).toBe(3);

      const tableLoc = provider.provideDefinition(
        fullDoc,
        new vscode.Position(11, 8)
      ) as vscode.Location;
      expect(tableLoc.range.start.line).toBe(11);

      const uiLoc = provider.provideDefinition(
        fullDoc,
        new vscode.Position(18, 14)
      ) as vscode.Location;
      expect(uiLoc.range.start.line).toBe(14);

      const eventLoc = provider.provideDefinition(
        fullDoc,
        new vscode.Position(6, 12)
      ) as vscode.Location;
      expect(eventLoc.range.start.line).toBe(20);

      const stateLoc = provider.provideDefinition(
        fullDoc,
        new vscode.Position(22, 8)
      ) as vscode.Location;
      expect(stateLoc.range.start.line).toBe(22);

      const methodLoc = provider.provideDefinition(
        fullDoc,
        new vscode.Position(5, 26)
      ) as vscode.Location;
      expect(methodLoc.range.start.line).toBe(1);

      expect(
        provider.provideDefinition(fullDoc, new vscode.Position(2, 0))
      ).toBeNull();
    });
  });

  describe('DraftrHoverProvider', () => {
    const doc = createMockDocument(`abstract class BaseService
  public log(): void

interface Repository
  save(): void

class OrderService extends BaseService implements Repository
  private secret: string
  public checkout(): boolean

db OrdersTable
  pk id: uuid
  fk user_id: Users.id

ui Button

ui Dashboard
  binds OrderService
  render ui.Button
  ui Header

event OrderPlaced(OrderPayload)

state CartStore
  items: string[]`);

    it('renders hover cards for classes, interfaces, tables, UI, events, and states', () => {
      const provider = new DraftrHoverProvider();
      const hoverText = (line: number, ch: number): string => {
        const hover = provider.provideHover(
          doc,
          new vscode.Position(line, ch)
        ) as vscode.Hover;
        return (hover.contents[0] as vscode.MarkdownString).value;
      };

      const clsText = hoverText(6, 10);
      expect(clsText).toContain('class OrderService');
      expect(clsText).toContain('Extends');
      expect(clsText).toContain('Implements');
      expect(clsText).toContain('Methods');
      expect(clsText).toContain('Properties');

      expect(hoverText(3, 12)).toContain('interface Repository');
      expect(hoverText(0, 18)).toContain('abstract class BaseService');

      const tblText = hoverText(10, 5);
      expect(tblText).toContain('db OrdersTable');
      expect(tblText).toContain('*(PK)*');
      expect(tblText).toContain('*(FK)*');

      const uiText = hoverText(16, 5);
      expect(uiText).toContain('ui Dashboard');
      expect(uiText).toContain('Bound services');
      expect(uiText).toContain('Renders');

      expect(hoverText(19, 6)).toContain('Parent');
      expect(hoverText(21, 8)).toContain('event OrderPlaced');

      const stateText = hoverText(23, 8);
      expect(stateText).toContain('state CartStore');
      expect(stateText).toContain('Fields (1)');

      expect(provider.provideHover(doc, new vscode.Position(2, 0))).toBeNull();
    });
  });

  describe('DraftrDocumentSymbolProvider', () => {
    it('builds outline symbols for all six domains and handles empty documents', () => {
      const provider = new DraftrDocumentSymbolProvider();
      expect(provider.provideDocumentSymbols(createMockDocument(''))).toEqual(
        []
      );

      const doc =
        createMockDocument(`class OrderService extends BaseService implements Payable
  private key: string
  public checkout(): boolean

ui Dashboard
  binds OrderService

db Orders
  pk id: uuid
  fk user_id: Users.id

api /api/v1/orders
  POST /checkout(): Order -> OrderService.checkout

event OrderPlaced(OrderEvent)

state CartStore
  items: string[]`);

      const symbols = provider.provideDocumentSymbols(
        doc
      ) as vscode.DocumentSymbol[];

      expect(symbols.map(s => s.name)).toEqual([
        'OrderService',
        'Dashboard',
        'Orders',
        '/api/v1/orders',
        'OrderPlaced',
        'CartStore',
      ]);
      expect(symbols[0].children.map(c => c.name)).toEqual([
        'checkout()',
        'key',
      ]);
      expect(symbols[2].children.map(c => c.name)).toEqual(['id', 'user_id']);
      expect(symbols[3].children[0].name).toBe('POST /checkout');
      expect(symbols[5].children[0].name).toBe('items');
    });
  });

  describe('DraftrCodeActionProvider', () => {
    it('replaces both binds and call direct DB leaks with AppService', () => {
      const provider = new DraftrCodeActionProvider();
      const doc = createMockDocument(`db UsersTable
  pk id: uuid

ui Dashboard
  binds UsersTable
  call UsersTable`);

      const bindsDiag = new vscode.Diagnostic(
        new vscode.Range(new vscode.Position(4, 2), new vscode.Position(4, 18)),
        'UI binds DB',
        vscode.DiagnosticSeverity.Warning
      );
      bindsDiag.source = 'draftr';
      bindsDiag.code = 'ui-db-leak-Dashboard-UsersTable';

      const callDiag = new vscode.Diagnostic(
        new vscode.Range(new vscode.Position(5, 2), new vscode.Position(5, 17)),
        'UI calls DB',
        vscode.DiagnosticSeverity.Warning
      );
      callDiag.source = 'draftr';
      callDiag.code = 'ui-direct-db';

      const foreignDiag = new vscode.Diagnostic(
        new vscode.Range(new vscode.Position(0, 0), new vscode.Position(0, 2)),
        'Other linter',
        vscode.DiagnosticSeverity.Warning
      );
      foreignDiag.source = 'other';

      const actions = provider.provideCodeActions(doc, bindsDiag.range, {
        diagnostics: [bindsDiag, callDiag, foreignDiag],
      } as unknown as vscode.CodeActionContext) as vscode.CodeAction[];

      expect(actions).toHaveLength(2);
      expect(actions[0].isPreferred).toBe(true);
      const edit0 = actions[0].edit as unknown as {
        edits: Array<{newText: string}>;
      };
      const edit1 = actions[1].edit as unknown as {
        edits: Array<{newText: string}>;
      };
      expect(edit0.edits[0].newText).toBe('  binds AppService');
      expect(edit1.edits[0].newText).toBe('  call AppService');
    });
  });

  describe('registerSemanticTokens and provider registrations', () => {
    it('provides semantic tokens and registers all seven providers', () => {
      let registeredProvider:
        | {
            provideDocumentSemanticTokens: (doc: vscode.TextDocument) => {
              data: number[];
            };
          }
        | undefined;
      vi.mocked(
        vscode.languages.registerDocumentSemanticTokensProvider
      ).mockImplementation((_selector, provider) => {
        registeredProvider = provider as unknown as {
          provideDocumentSemanticTokens: (doc: vscode.TextDocument) => {
            data: number[];
          };
        };
        return {dispose: vi.fn()};
      });

      const subscriptions: vscode.Disposable[] = [];
      const context = {subscriptions} as unknown as vscode.ExtensionContext;

      registerDiagnostics(context);
      registerCompletions(context);
      registerSymbols(context);
      registerDefinitions(context);
      registerHover(context);
      registerCodeActions(context);
      registerSemanticTokens(context);

      expect(subscriptions.length).toBeGreaterThanOrEqual(10);

      const doc = createMockDocument(
        'class UserService\n  public id: string\n  public getUser(): string\n    call DB.query()'
      );
      const tokens = registeredProvider?.provideDocumentSemanticTokens(doc);
      expect(tokens?.data.length).toBeGreaterThan(0);
    });
  });
});
