import {describe, expect, it} from 'vitest';

import {getSemanticTokens, SEMANTIC_TOKEN_TYPES} from './semantic-tokens';

describe('semantic-tokens', () => {
  it('defines expected SEMANTIC_TOKEN_TYPES order', () => {
    expect(SEMANTIC_TOKEN_TYPES).toEqual([
      'class',
      'keyword',
      'modifier',
      'namespace',
      'type',
      'variable',
      'function',
      'string',
      'number',
    ]);
  });

  it('classifies declarations, methods, properties, types, invocations, strings, and numbers', () => {
    const code = `class OrderService extends BaseService
  public count: number = "default"
  public checkout(amount: OrderTotal): boolean
    call PaymentGateway.charge

function helperFn(): void

state OrderStore
  action reset: void

api /v1/orders
  GET /list -> OrderService.checkout
`;
    const tokens = getSemanticTokens(code);
    expect(tokens.length).toBeGreaterThan(0);

    // Ensure tokens are sorted by line and startChar and non-overlapping
    for (let i = 1; i < tokens.length; i++) {
      const prev = tokens[i - 1];
      const curr = tokens[i];
      expect(
        curr.line > prev.line ||
          (curr.line === prev.line &&
            curr.startChar >= prev.startChar + prev.length)
      ).toBe(true);
    }

    // Check that object declaration (0), keyword (1), modifier (2), target (3), type (4), variable (5), function (6), string (7) are all emitted
    const emittedTypes = new Set(tokens.map(t => t.tokenType));
    expect(emittedTypes.has(0)).toBe(true);
    expect(emittedTypes.has(1)).toBe(true);
    expect(emittedTypes.has(2)).toBe(true);
    expect(emittedTypes.has(3)).toBe(true);
    expect(emittedTypes.has(4)).toBe(true);
    expect(emittedTypes.has(5)).toBe(true);
    expect(emittedTypes.has(6)).toBe(true);
    expect(emittedTypes.has(7)).toBe(true);
  });

  it('classifies function and endpoint targets like other targets', () => {
    const code =
      'class A\n  run(): void\n    call ::helper\n    call Orders POST /orders\n';
    const targets = getSemanticTokens(code).filter(t => t.tokenType === 3);
    expect(targets.map(t => t.line)).toEqual([2, 3]);
  });
});
