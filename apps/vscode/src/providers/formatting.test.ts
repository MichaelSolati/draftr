import {describe, expect, it, vi} from 'vitest';

const vscodeMocks = vi.hoisted(() => {
  class MockPosition {
    constructor(
      public readonly line: number,
      public readonly character: number
    ) {}
  }

  class MockRange {
    constructor(
      public readonly start: MockPosition,
      public readonly end: MockPosition
    ) {}
  }

  const TextEdit = {
    replace: vi.fn((range: MockRange, newText: string) => ({range, newText})),
  };

  const languages = {
    registerOnTypeFormattingEditProvider: vi.fn(() => ({dispose: vi.fn()})),
  };

  return {MockPosition, MockRange, TextEdit, languages};
});

vi.mock('vscode', () => ({
  Position: vscodeMocks.MockPosition,
  Range: vscodeMocks.MockRange,
  TextEdit: vscodeMocks.TextEdit,
  languages: vscodeMocks.languages,
}));

import * as vscode from 'vscode';

import {
  DraftrOnTypeFormattingProvider,
  registerOnTypeFormatting,
} from './formatting';

function createMockDocument(text: string): vscode.TextDocument {
  const lines = text.split('\n');
  return {
    lineCount: lines.length,
    lineAt: (line: number) => ({text: lines[line] ?? ''}),
    getText: () => text,
  } as unknown as vscode.TextDocument;
}

describe('DraftrOnTypeFormattingProvider', () => {
  it('expands +, -, #, and context-aware -> shortcuts on Space', () => {
    const provider = new DraftrOnTypeFormattingProvider();

    const plusDoc = createMockDocument('class OrderService\n  + ');
    const plusEdits = provider.provideOnTypeFormattingEdits(
      plusDoc,
      new vscode.Position(1, 4),
      ' '
    );
    expect(plusEdits).toHaveLength(1);
    expect(plusEdits[0]).toEqual(expect.objectContaining({newText: 'public '}));

    const minusDoc = createMockDocument('class OrderService\n  - ');
    const minusEdits = provider.provideOnTypeFormattingEdits(
      minusDoc,
      new vscode.Position(1, 4),
      ' '
    );
    expect(minusEdits[0]).toEqual(
      expect.objectContaining({newText: 'private '})
    );

    const hashDoc = createMockDocument('class OrderService\n  # ');
    const hashEdits = provider.provideOnTypeFormattingEdits(
      hashDoc,
      new vscode.Position(1, 4),
      ' '
    );
    expect(hashEdits[0]).toEqual(
      expect.objectContaining({newText: 'protected '})
    );

    const uiArrowDoc = createMockDocument('ui CheckoutForm\n  -> ');
    const uiArrowEdits = provider.provideOnTypeFormattingEdits(
      uiArrowDoc,
      new vscode.Position(1, 5),
      ' '
    );
    expect(uiArrowEdits[0]).toEqual(
      expect.objectContaining({newText: 'binds '})
    );

    const classArrowDoc = createMockDocument(
      'class OrderService\n  public run(): void\n    -> '
    );
    const classArrowEdits = provider.provideOnTypeFormattingEdits(
      classArrowDoc,
      new vscode.Position(2, 7),
      ' '
    );
    expect(classArrowEdits[0]).toEqual(
      expect.objectContaining({newText: 'call '})
    );
  });

  it('ignores non-space characters and non-shortcut prefixes', () => {
    const provider = new DraftrOnTypeFormattingProvider();
    const doc = createMockDocument('class A\n  public foo ');

    expect(
      provider.provideOnTypeFormattingEdits(
        doc,
        new vscode.Position(1, 4),
        '\n'
      )
    ).toEqual([]);
    expect(
      provider.provideOnTypeFormattingEdits(doc, new vscode.Position(1, 1), ' ')
    ).toEqual([]);
    expect(
      provider.provideOnTypeFormattingEdits(
        doc,
        new vscode.Position(1, 13),
        ' '
      )
    ).toEqual([]);
  });

  it('registers the Space on-type formatting provider on the extension context', () => {
    const context = {
      subscriptions: [] as vscode.Disposable[],
    } as unknown as vscode.ExtensionContext;

    registerOnTypeFormatting(context);

    expect(
      vscodeMocks.languages.registerOnTypeFormattingEditProvider
    ).toHaveBeenCalledWith(
      'draftr',
      expect.any(DraftrOnTypeFormattingProvider),
      ' '
    );
    expect(context.subscriptions).toHaveLength(1);
  });
});
