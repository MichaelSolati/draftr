import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('api routes and endpoints parsing', () => {
  it('parses routes and endpoints with verbs, types, and handlers', () => {
    const code = `
api /api/v1/users
  GET /: ListUsersResponse
    call UserController.list
  POST / (req: CreateUserRequest): User
    call UserController.create
  DELETE /{id}: void
    call UserController.remove
`;
    const result = parseOutline(code);

    expect(result.apiRoutes).toHaveLength(1);
    const route = result.apiRoutes[0];
    expect(route.path).toBe('/api/v1/users');
    expect(route.endpoints).toHaveLength(3);

    expect(route.endpoints[0].method).toBe('GET');
    expect(route.endpoints[0].responseType).toBe('ListUsersResponse');
    expect(route.endpoints[0].targetHandler).toEqual({
      targetClass: 'UserController',
      targetMethod: 'list',
    });

    expect(route.endpoints[1].method).toBe('POST');
    expect(route.endpoints[1].requestType).toBe('CreateUserRequest');
    expect(route.endpoints[1].responseType).toBe('User');

    expect(route.endpoints[2].method).toBe('DELETE');
    expect(route.endpoints[2].responseType).toBe('void');

    const edge = result.connections.find(
      c => c.sourceId === route.id && c.sourceMember === '/'
    );
    expect(edge?.targetMember).toBe('list');
  });

  it('parses {param} path segments, including nested ones', () => {
    const result = parseOutline(`
api /api/v1/users
  GET /{userId}(string): User
    call UserController.get
  GET /{userId}/orders/{orderId}(): Order
`);

    expect(result.diagnostics).toEqual([]);
    const [byId, nested] = result.apiRoutes[0].endpoints;
    expect(byId.name).toBe('/{userId}');
    expect(byId.requestType).toBe('string');
    expect(nested.name).toBe('/{userId}/orders/{orderId}');
  });

  it('reports :param path segments with a hint to use braces', () => {
    const result = parseOutline(`
api /api/v1/users
  GET /:id(string): User
`);

    expect(result.diagnostics).toEqual([
      {
        line: 3,
        message: 'Use {name} for path parameters, not :name',
        severity: 'error',
      },
    ]);
  });
});

describe('route path characters', () => {
  it('accepts dots, tildes, percent signs, and at signs', () => {
    const result = parseOutline(`
api /data
  GET /stickers.json(): StickerIndex
  GET /@v2.3.1/names.csv(): Names
  GET /files/{id}.webp(string): Image
  GET /~me/a%20b(): Page
`);
    expect(result.diagnostics).toEqual([]);
    expect(result.apiRoutes[0].endpoints.map(e => e.name)).toEqual([
      '/stickers.json',
      '/@v2.3.1/names.csv',
      '/files/{id}.webp',
      '/~me/a%20b',
    ]);
  });
});

describe('duplicate endpoints', () => {
  it('errors on the same verb and path twice in one api', () => {
    const result = parseOutline('api /orders\n  GET /list\n  GET /list\n');
    expect(result.diagnostics).toEqual([
      expect.objectContaining({
        severity: 'error',
        message: 'Duplicate endpoint "GET /list" in "/orders"',
      }),
    ]);
  });

  it('allows different verbs on the same path', () => {
    const result = parseOutline('api /orders\n  GET /list\n  POST /list\n');
    expect(result.diagnostics).toEqual([]);
  });
});
