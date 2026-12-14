import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('events, functions, and state parsing', () => {
  it('parses events with payload types and targets', () => {
    const code = `
event OrderPlaced(orderId: string)
  call OrderNotifier.sendEmail
event UserRegistered(user: UserData)
  call AnalyticsService.track
`;
    const result = parseOutline(code);

    expect(result.events).toHaveLength(2);
    expect(result.events[0].name).toBe('OrderPlaced');
    expect(result.events[0].payloadType).toBe('string');
    expect(result.events[0].targets).toEqual([
      {targetClass: 'OrderNotifier', targetMethod: 'sendEmail'},
    ]);

    expect(result.events[1].name).toBe('UserRegistered');
    expect(result.events[1].payloadType).toBe('UserData');
  });

  it('parses top-level functions with actions', () => {
    const code = `
function calculateTax(subtotal: number, rate?: number): number
  query TaxTable.getRate
`;
    const result = parseOutline(code);

    expect(result.functions).toHaveLength(1);
    const fn = result.functions![0];
    expect(fn.name).toBe('calculateTax');
    expect(fn.parameters).toHaveLength(2);
    expect(fn.parameters[1].isOptional).toBe(true);
    expect(fn.returnType).toBe('number');
    expect(fn.calls).toHaveLength(1);
    expect(fn.calls![0]).toEqual({
      targetClass: 'TaxTable',
      targetMethod: 'getRate',
      verb: 'query',
    });
  });

  it('parses state definitions with properties and state actions', () => {
    const code = `
state CartState
  items: CartItem[]
  total: number
  action addItem: void
  action checkout: Promise<void>
`;
    const result = parseOutline(code);

    expect(result.states).toHaveLength(1);
    const st = result.states[0];
    expect(st.name).toBe('CartState');
    expect(st.fields).toEqual([
      {name: 'items', type: 'CartItem[]', modifier: undefined},
      {name: 'total', type: 'number', modifier: undefined},
      {name: 'addItem', type: 'void', modifier: 'action'},
      {name: 'checkout', type: 'Promise<void>', modifier: 'action'},
    ]);
  });
});
