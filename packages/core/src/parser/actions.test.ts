import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('actions and method calls parsing', () => {
  it('resolves self/this and method invocations', () => {
    const code = `
class AuthService
  login(): void
    call this.verifyCredentials
    emit EventBus.UserLoggedIn: AuthPayload
    dispatch ReduxStore.setUser(user)

  verifyCredentials(): boolean
    query UserDb.find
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
    call runTask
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
  bind PaymentGateway
`;
    const result = parseOutline(code);
    const bindEdge = result.connections.find(
      c => c.sourceId === 'entity-OrderManager'
    );
    expect(bindEdge?.type).toBe('invokes');
  });
});

describe('removed syntax', () => {
  it.each([
    ['->', 'class A\n  run(): void\n    -> Other.go\n'],
    ['calls', 'class A\n  run(): void\n    calls Other.go\n'],
    ['invokes', 'class A\n  run(): void\n    invokes Other.go\n'],
    ['binds', 'ui V\n  binds Svc\n'],
    ['inline verb', 'class A\n  run(): void call Other.go\n'],
    ['route arrow', 'api /a\n  GET /x(): User -> H.go\n'],
    ['event arrow', 'event E(P) -> H.go\n'],
  ])('rejects %s', (_, code) => {
    expect(parseOutline(code).diagnostics.length).toBeGreaterThan(0);
  });
});

describe('event and endpoint handlers', () => {
  it('registers every call under an event as a handler', () => {
    const result = parseOutline(`
event OrderPlaced(Order)
  call MailService.sendReceipt
  call AuditService.record
`);
    expect(result.diagnostics).toEqual([]);
    expect(result.events[0].targets).toEqual([
      {targetClass: 'MailService', targetMethod: 'sendReceipt'},
      {targetClass: 'AuditService', targetMethod: 'record'},
    ]);
    expect(result.connections.map(c => c.type)).toEqual(['emits', 'emits']);
  });

  it('links an endpoint to its handler with an invokes edge', () => {
    const result = parseOutline(`
api /orders
  POST /checkout(Order): Receipt
    call OrderService.checkout
`);
    expect(result.diagnostics).toEqual([]);
    expect(result.apiRoutes[0].endpoints[0].targetHandler).toEqual({
      targetClass: 'OrderService',
      targetMethod: 'checkout',
    });
    expect(result.connections).toMatchObject([
      {type: 'invokes', sourceMember: '/checkout', targetMember: 'checkout'},
    ]);
  });

  it('requires a method and the call verb', () => {
    const result = parseOutline(`
event E(P)
  call Handler
api /a
  GET /x(): User
    query Db.find
`);
    expect(result.diagnostics.map(d => d.message)).toEqual([
      'Handler must name a method, for example "call Handler.method"',
      'Handlers use call, not "query"',
    ]);
  });
});
