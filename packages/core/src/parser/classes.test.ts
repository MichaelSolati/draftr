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

  public findUser(id: string, active?: boolean): User
  private validate(id: string): boolean
  protected notify(): void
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

  it('reports a diagnostic for raw +, -, and # visibility symbols', () => {
    const result = parseOutline(
      'class Legacy\n  + open(): void\n  - secret: string\n  # guard(): void\n'
    );
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].line).toBe(2);
  });
});

describe('keywords as names', () => {
  it('accepts keywords as property, method, and parameter names', () => {
    const result = parseOutline(`
class Store
  state: UiState
  query: string
  state(): NetworkState
  get(url: string): string | null
  set(key: string, value: string): void
  type(char: string): void
  private render(): void
  canDownload(state: DownloadState, index: number): boolean
  get total: number
  bundled: function
`);
    expect(result.diagnostics).toEqual([]);
    const [store] = result.classes;
    expect(store.properties.map(p => p.name)).toEqual([
      'state',
      'query',
      'total',
      'bundled',
    ]);
    expect(store.methods.map(m => m.name)).toEqual([
      'state',
      'get',
      'set',
      'type',
      'render',
      'canDownload',
    ]);
    expect(store.methods[5].parameters.map(p => p.name)).toEqual([
      'state',
      'index',
    ]);
    expect(store.properties[3].type).toBe('function');
  });

  it('still reads keywords as keywords in keyword positions', () => {
    const result = parseOutline(`
class Service
  load(): void
    query Db.find
    emit Loaded
state Cart
  items: Item[]
`);
    expect(result.diagnostics).toEqual([]);
    expect(result.classes[0].methods[0].calls?.map(c => c.verb)).toEqual([
      'query',
      'emit',
    ]);
    expect(result.states).toHaveLength(1);
  });
});
