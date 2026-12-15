import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('actions and method calls parsing', () => {
  it('resolves method invocations', () => {
    const code = `
class AuthService
  login(): void
    call verifyCredentials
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

describe('call targets', () => {
  const calls = (code: string, cls = 0) =>
    parseOutline(code).classes[cls].methods[0].calls;

  it('treats a bare call as a method of the current class, whatever its case', () => {
    expect(
      calls('class A\n  run(): void\n    call Later\n  Later(): void\n')
    ).toEqual([{targetClass: 'A', targetMethod: 'Later', verb: 'call'}]);
  });

  it('reads emit, query, mutate, dispatch and render names as entities', () => {
    const result = parseOutline(
      'class A\n  run(): void\n    emit ping\n    query orders\n'
    );
    expect(result.classes[0].methods[0].calls).toEqual([
      {targetClass: 'ping', targetMethod: '', verb: 'emit'},
      {targetClass: 'orders', targetMethod: '', verb: 'query'},
    ]);
    expect(result.connections.map(c => c.targetId)).toEqual([
      'entity-ping',
      'entity-orders',
    ]);
  });

  it('targets a function with ::', () => {
    const result = parseOutline(
      'function helper(): void\n\nclass A\n  helper(): void\n  run(): void\n    call ::helper\n'
    );
    expect(result.classes[0].methods[1].calls).toEqual([
      {
        targetClass: 'helper',
        targetMethod: '',
        targetKind: 'function',
        verb: 'call',
      },
    ]);
    expect(result.connections[0].targetId).toBe('func-helper');
    expect(result.connections[0].targetMember).toBeUndefined();
  });

  it('lets a function call a function with ::', () => {
    const result = parseOutline(
      'function a(): void\n  call ::b\n\nfunction b(): void\n'
    );
    expect(result.functions?.[0].calls?.[0].targetKind).toBe('function');
    expect(result.diagnostics).toEqual([]);
  });

  it('rejects a bare call in a function', () => {
    const result = parseOutline('function a(): void\n  call b\n');
    expect(result.diagnostics[0]).toMatchObject({
      line: 2,
      severity: 'error',
      message: 'Call a function with "::b".',
    });
    expect(result.connections).toEqual([]);
  });

  it('rejects a bare call outside a class or function', () => {
    const result = parseOutline('ui Cart\n  call checkout\n');
    expect(result.diagnostics[0].message).toBe(
      'Name the target as "Class.method": "call checkout".'
    );
  });

  it('rejects a member on a function target', () => {
    const result = parseOutline('function a(): void\n  call ::b.c\n');
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it('rejects :: with a verb other than call', () => {
    const result = parseOutline('function a(): void\n  emit ::b\n');
    expect(result.diagnostics[0].message).toBe(
      'Only "call" can target a function with "::".'
    );
  });

  it('targets an API endpoint by verb and path', () => {
    const result = parseOutline(
      'api Orders\n  POST /orders(item: Item): Order\n\nui Cart\n  call Orders POST /orders(item: Item)\n'
    );
    const edge = result.connections.find(c => c.sourceId === 'ui-Cart');
    expect(edge).toMatchObject({
      targetId: 'api-Orders',
      targetMember: 'POST /orders',
    });
  });

  it('targets an API declared by its path', () => {
    const result = parseOutline(
      'api /api/v1/orders\n  POST /create(item: Item): Order\n\nui Cart\n  call /api/v1/orders POST /create\n'
    );
    expect(
      result.connections.find(c => c.sourceId === 'ui-Cart')
    ).toMatchObject({
      targetId: result.apiRoutes[0].id,
      targetMember: 'POST /create',
    });
  });

  it('keeps one edge and one call for a repeated call', () => {
    const result = parseOutline(
      'class R\n  save(): void\n\nclass A\n  run(): void\n    call R.save\n    call R.save\n'
    );
    expect(result.classes[1].methods[0].calls).toHaveLength(1);
    expect(result.connections).toHaveLength(1);
  });
});
