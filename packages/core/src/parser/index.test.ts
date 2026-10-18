import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('parseOutline integration & error recovery', () => {
  it('parses a multi-entity architecture outline and resolves all edges', () => {
    const code = `
ui UserDashboard
  binds UserState
  render UserCard

state UserState
  users: User[]
  action refresh: void

class UserService
  getUsers(): User[]
    query UserDb.find

db UserDb
  pk id: string
  name: string

api /api/v1/users
  GET /: User[] -> UserService.getUsers

event UserCreated(id: string) -> UserService.notify
`;
    const result = parseOutline(code);

    expect(result.uiComponents).toHaveLength(1);
    expect(result.states).toHaveLength(1);
    expect(result.classes).toHaveLength(1);
    expect(result.tables).toHaveLength(1);
    expect(result.apiRoutes).toHaveLength(1);
    expect(result.events).toHaveLength(1);

    expect(result.diagnostics).toHaveLength(0);

    const bindsEdge = result.connections.find(c => c.type === 'binds');
    expect(bindsEdge?.targetId).toBe('state-UserState');

    const renderEdge = result.connections.find(c => c.type === 'render');
    expect(renderEdge?.targetId).toBe('ui-UserCard');

    const queryEdge = result.connections.find(c => c.type === 'query');
    expect(queryEdge?.targetId).toBe('table-UserDb');

    const routeEdge = result.connections.find(
      c => c.sourceId === 'api-_api_v1_users'
    );
    expect(routeEdge?.targetId).toBe('entity-UserService');

    const eventEdge = result.connections.find(
      c => c.sourceId === 'event-UserCreated'
    );
    expect(eventEdge?.targetId).toBe('entity-UserService');
  });

  it('records incomplete invocation statements without crashing', () => {
    const code = `
class BrokenService
  doWork(): void
    -> emit
`;
    const result = parseOutline(code);
    expect(result.diagnostics.length).toBeGreaterThan(0);
    const incomplete = result.diagnostics.find(d =>
      d.message.includes('Incomplete invocation statement')
    );
    expect(incomplete).toBeDefined();
    expect(incomplete?.severity).toBe('info');
  });

  it('records syntax error diagnostics for invalid code', () => {
    const code = `
class %%% Invalid
`;
    const result = parseOutline(code);
    expect(result.diagnostics.some(d => d.message === 'Syntax error')).toBe(
      true
    );
  });
});
