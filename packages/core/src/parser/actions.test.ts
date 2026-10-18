import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('actions and method calls parsing', () => {
  it('resolves self/this and method invocations', () => {
    const code = `
class AuthService
  login(): void
    -> this.verifyCredentials
    -> emit EventBus.UserLoggedIn: AuthPayload
    -> dispatch ReduxStore.setUser(user)

  verifyCredentials(): boolean
    -> query UserDb.find
`;
    const result = parseOutline(code);
    const auth = result.classes[0];
    const login = auth.methods.find(m => m.name === 'login');

    expect(login?.calls).toHaveLength(3);
    expect(login?.calls![0]).toEqual({
      targetClass: 'AuthService',
      targetMethod: 'verifyCredentials',
      verb: 'call',
    });
    expect(login?.calls![1].verb).toBe('emit');
    expect(login?.calls![1].payload).toBe('AuthPayload');
    expect(login?.calls![2].verb).toBe('dispatch');
    expect(login?.calls![2].payload).toBe('user');
  });

  it('resolves single identifier methods on current entity', () => {
    const code = `
class Worker
  work(): void
    -> runTask
  runTask(): void
`;
    const result = parseOutline(code);
    const worker = result.classes[0];
    const work = worker.methods.find(m => m.name === 'work');
    expect(work?.calls![0].targetClass).toBe('Worker');
    expect(work?.calls![0].targetMethod).toBe('runTask');
  });

  it('handles class-level binds declarations', () => {
    const code = `
class OrderManager
  binds PaymentGateway
`;
    const result = parseOutline(code);
    const bindEdge = result.connections.find(
      c => c.sourceId === 'entity-OrderManager'
    );
    expect(bindEdge?.type).toBe('invokes');
  });
});
