import {describe, expect, it} from 'vitest';

import {parseOutline} from './index';

describe('classes parsing', () => {
  it('parses standard classes with properties, methods, and modifiers', () => {
    const code = `
class UserService extends BaseService implements IService
  private id: string
  protected count?: number
  public static maxCount: number
  get status: string
  set status: string

  +findUser(id: string, active?: boolean): User
  -validate(id: string): boolean
  #notify(): void
  async sync(): Promise<void>
`;
    const result = parseOutline(code);

    expect(result.classes).toHaveLength(1);
    const cls = result.classes[0];
    expect(cls.name).toBe('UserService');
    expect(cls.kind).toBe('class');
    expect(cls.superClass).toBe('BaseService');
    expect(cls.interfaces).toEqual(['IService']);

    expect(cls.properties).toHaveLength(5);
    expect(cls.properties[0]).toEqual({
      name: 'id',
      visibility: 'private',
      type: 'string',
      isOptional: undefined,
      isStatic: undefined,
      accessor: undefined,
    });
    expect(cls.properties[1].isOptional).toBe(true);
    expect(cls.properties[1].visibility).toBe('protected');
    expect(cls.properties[2].isStatic).toBe(true);
    expect(cls.properties[3].accessor).toBe('get');
    expect(cls.properties[4].accessor).toBe('set');

    expect(cls.methods).toHaveLength(4);
    expect(cls.methods[0].name).toBe('findUser');
    expect(cls.methods[0].visibility).toBe('public');
    expect(cls.methods[0].parameters).toEqual([
      {name: 'id', type: 'string', isOptional: undefined},
      {name: 'active', type: 'boolean', isOptional: true},
    ]);
    expect(cls.methods[0].returnType).toBe('User');
    expect(cls.methods[1].visibility).toBe('private');
    expect(cls.methods[2].visibility).toBe('protected');
    expect(cls.methods[3].isAsync).toBe(true);

    const inheritsEdge = result.connections.find(c => c.type === 'inherits');
    expect(inheritsEdge).toBeDefined();
    expect(inheritsEdge?.sourceId).toBe('entity-UserService');
    expect(inheritsEdge?.targetId).toBe('entity-BaseService');

    const implementsEdge = result.connections.find(
      c => c.type === 'implements'
    );
    expect(implementsEdge).toBeDefined();
    expect(implementsEdge?.sourceId).toBe('entity-UserService');
    expect(implementsEdge?.targetId).toBe('entity-IService');
  });

  it('parses abstract classes, interfaces, and types', () => {
    const code = `
abstract class BaseController
  run(): void

interface Repository
  getById(id: string): any

type TokenPayload
  sub: string
`;
    const result = parseOutline(code);
    expect(result.classes).toHaveLength(3);
    expect(result.classes[0].kind).toBe('abstract');
    expect(result.classes[1].kind).toBe('interface');
    expect(result.classes[2].kind).toBe('type');
  });
});
