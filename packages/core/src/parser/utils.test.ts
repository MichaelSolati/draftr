import {describe, expect, it} from 'vitest';

import {
  createLineLookup,
  parseVisibility,
  resolveTargetEntityId,
} from './utils';

describe('resolveTargetEntityId', () => {
  const classes = [
    {
      id: 'entity-User',
      name: 'User',
      kind: 'class' as const,
      properties: [],
      methods: [],
    },
  ];
  const tables = [{id: 'table-users', name: 'users', columns: []}];
  const apiRoutes = [{id: 'api-_users', path: '/users', endpoints: []}];
  const events = [{id: 'event-UserCreated', name: 'UserCreated', targets: []}];
  const states = [{id: 'state-UserState', name: 'UserState', fields: []}];
  const functions = [
    {
      id: 'func-hashPassword',
      name: 'hashPassword',
      visibility: 'public' as const,
      parameters: [],
      returnType: 'string',
    },
  ];

  it('resolves matching class by name', () => {
    expect(
      resolveTargetEntityId(
        'User',
        classes,
        tables,
        apiRoutes,
        events,
        states,
        functions
      )
    ).toBe('entity-User');
  });

  it('resolves matching table by name', () => {
    expect(
      resolveTargetEntityId(
        'users',
        classes,
        tables,
        apiRoutes,
        events,
        states,
        functions
      )
    ).toBe('table-users');
  });

  it('resolves matching api route by path or id', () => {
    expect(
      resolveTargetEntityId(
        '/users',
        classes,
        tables,
        apiRoutes,
        events,
        states,
        functions
      )
    ).toBe('api-_users');
    expect(
      resolveTargetEntityId(
        'api-_users',
        classes,
        tables,
        apiRoutes,
        events,
        states,
        functions
      )
    ).toBe('api-_users');
  });

  it('resolves matching event by name', () => {
    expect(
      resolveTargetEntityId(
        'UserCreated',
        classes,
        tables,
        apiRoutes,
        events,
        states,
        functions
      )
    ).toBe('event-UserCreated');
  });

  it('resolves matching state by name', () => {
    expect(
      resolveTargetEntityId(
        'UserState',
        classes,
        tables,
        apiRoutes,
        events,
        states,
        functions
      )
    ).toBe('state-UserState');
  });

  it('resolves matching function by name', () => {
    expect(
      resolveTargetEntityId(
        'hashPassword',
        classes,
        tables,
        apiRoutes,
        events,
        states,
        functions
      )
    ).toBe('func-hashPassword');
  });

  it('falls back to entity-prefix for unknown targets', () => {
    expect(
      resolveTargetEntityId(
        'Unknown',
        classes,
        tables,
        apiRoutes,
        events,
        states,
        functions
      )
    ).toBe('entity-Unknown');
  });
});

describe('createLineLookup', () => {
  it('computes 1-indexed lines correctly from character offsets', () => {
    const text = 'line1\nline2\nline3';
    const getLine = createLineLookup(text);
    expect(getLine(0)).toBe(1);
    expect(getLine(5)).toBe(1);
    expect(getLine(6)).toBe(2);
    expect(getLine(12)).toBe(3);
  });
});

describe('parseVisibility', () => {
  it('parses private, protected, and public visibility tokens', () => {
    expect(parseVisibility('-')).toBe('private');
    expect(parseVisibility('private')).toBe('private');
    expect(parseVisibility('#')).toBe('protected');
    expect(parseVisibility('protected')).toBe('protected');
    expect(parseVisibility('+')).toBe('public');
    expect(parseVisibility('public')).toBe('public');
    expect(parseVisibility('readonly')).toBe('public');
    expect(parseVisibility(undefined)).toBe('public');
  });
});
