import {describe, expect, it} from 'vitest';

import type {ClassSpec} from '../types';
import {checkInterfaceContracts} from './contracts';

describe('checkInterfaceContracts', () => {
  it('detects missing methods when implementing an interface', () => {
    const classes: ClassSpec[] = [
      {
        id: 'iface-repo',
        name: 'Repository',
        kind: 'interface',
        properties: [],
        methods: [
          {
            name: 'findById',
            returnType: 'object',
            visibility: 'public',
            parameters: [],
          },
          {
            name: 'save',
            returnType: 'void',
            visibility: 'public',
            parameters: [],
          },
        ],
      },
      {
        id: 'cls-sql',
        name: 'SqlRepository',
        kind: 'class',
        properties: [],
        interfaces: ['Repository'],
        methods: [
          {
            name: 'findById',
            returnType: 'object',
            visibility: 'public',
            parameters: [],
          },
        ],
      },
    ];

    const issues = checkInterfaceContracts(classes);

    expect(issues.length).toBe(1);
    expect(issues[0].title).toBe('Interface Contract Violation');
    expect(issues[0].description).toContain('save()');
    expect(issues[0].affectedEntityId).toBe('cls-sql');
  });

  it('permits fully implemented interfaces', () => {
    const classes: ClassSpec[] = [
      {
        id: 'iface-auth',
        name: 'Authenticator',
        kind: 'interface',
        properties: [],
        methods: [
          {
            name: 'authenticate',
            returnType: 'boolean',
            visibility: 'public',
            parameters: [],
          },
          {
            name: 'revokeToken',
            returnType: 'void',
            visibility: 'public',
            parameters: [],
          },
        ],
      },
      {
        id: 'cls-session-auth',
        name: 'SessionAuth',
        kind: 'class',
        properties: [],
        interfaces: ['Authenticator'],
        methods: [
          {
            name: 'authenticate',
            returnType: 'boolean',
            visibility: 'public',
            parameters: [],
          },
          {
            name: 'revokeToken',
            returnType: 'void',
            visibility: 'public',
            parameters: [],
          },
        ],
      },
    ];

    const issues = checkInterfaceContracts(classes);

    expect(issues).toEqual([]);
  });

  it('handles unknown interfaces gracefully', () => {
    const classes: ClassSpec[] = [
      {
        id: 'cls-sql',
        name: 'SqlRepository',
        kind: 'class',
        properties: [],
        interfaces: ['UnknownInterface'],
        methods: [],
      },
    ];

    const issues = checkInterfaceContracts(classes);

    expect(issues).toEqual([]);
  });
});
