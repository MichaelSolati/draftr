import {describe, expect, it} from 'vitest';

import type {ArchitectureProject} from '../types';
import {createEntityContext} from './context';

describe('EntityLookupContext', () => {
  it('extracts known entity names from complete project', () => {
    const project: ArchitectureProject = {
      id: 'proj',
      name: 'Test Project',
      rawOutlineText: '',
      classes: [
        {
          id: 'cls-1',
          name: 'UserService',
          kind: 'class',
          properties: [],
          methods: [],
        },
      ],
      tables: [{id: 'tbl-1', name: 'UsersTable', columns: []}],
      events: [{id: 'evt-1', name: 'UserCreated', targets: []}],
      states: [{id: 'st-1', name: 'UserState', fields: []}],
      functions: [
        {
          id: 'fn-1',
          name: 'hashPassword',
          visibility: 'public',
          parameters: [],
          returnType: 'string',
        },
      ],
      apiRoutes: [
        {
          id: 'route-users',
          path: '/api/v1/users',
          endpoints: [],
        },
      ],
      uiComponents: [
        {
          id: 'ui-1',
          name: 'UserProfile',
          children: [],
          boundLogicEntities: [],
        },
      ],
      connections: [],
      createdAt: 0,
      updatedAt: 0,
    };

    const ctx = createEntityContext(project);

    expect(ctx.knownClassNames.has('UserService')).toBe(true);
    expect(ctx.knownTableNames.has('UsersTable')).toBe(true);
    expect(ctx.knownEventNames.has('UserCreated')).toBe(true);
    expect(ctx.knownStateNames.has('UserState')).toBe(true);
    expect(ctx.knownFunctionNames.has('hashPassword')).toBe(true);
    expect(ctx.knownApiNames.has('/api/v1/users')).toBe(true);
    expect(ctx.knownApiNames.has('route-users')).toBe(true);
    expect(ctx.knownUIComponentNames.has('UserProfile')).toBe(true);
    expect(ctx.allEntityNames.size).toBe(8);
  });

  it('handles empty or undefined optional collections gracefully', () => {
    const project: ArchitectureProject = {
      id: 'empty',
      name: 'Empty Project',
      rawOutlineText: '',
      classes: [],
      uiComponents: [],
      connections: [],
      createdAt: 0,
      updatedAt: 0,
    };

    const ctx = createEntityContext(project);

    expect(ctx.knownClassNames.size).toBe(0);
    expect(ctx.knownTableNames.size).toBe(0);
    expect(ctx.knownEventNames.size).toBe(0);
    expect(ctx.knownStateNames.size).toBe(0);
    expect(ctx.knownFunctionNames.size).toBe(0);
    expect(ctx.knownApiNames.size).toBe(0);
    expect(ctx.knownUIComponentNames.size).toBe(0);
    expect(ctx.allEntityNames.size).toBe(0);
  });
});
