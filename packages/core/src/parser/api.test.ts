import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('api routes and endpoints parsing', () => {
  it('parses routes and endpoints with verbs, types, and handlers', () => {
    const code = `
api /api/v1/users
  GET /: ListUsersResponse -> UserController.list
  POST / (req: CreateUserRequest): User -> mutate UserController.create
  DELETE /{id}: void -> delete UserController.remove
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
});
