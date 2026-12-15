import {describe, expect, it} from 'vitest';

import {parseOutline} from '../parser';
import type {ArchitectureProject} from '../types';
import {
  exportToMermaidClassDiagram,
  exportToMermaidERDiagram,
  exportToMermaidFlowchart,
} from './mermaid';

describe('Mermaid Exporter', () => {
  describe('exportToMermaidClassDiagram', () => {
    it('exports classes, properties, methods, and member invocation connections', () => {
      const text = `
class UserService
  private secretKey: string
  protected internalToken: string
  public name: string
  private hash(): string
  protected validate(token: string): boolean
  public login(username: string, pass: string): boolean
    call AuthService.verify

class AuthService
  public verify(user: string): boolean
`;
      const parsed = parseOutline(text);
      const project: ArchitectureProject = {
        id: 'proj-1',
        name: 'Test Project',
        rawOutlineText: text,
        classes: parsed.classes,
        uiComponents: parsed.uiComponents,
        tables: parsed.tables,
        apiRoutes: parsed.apiRoutes,
        events: parsed.events,
        states: parsed.states,
        connections: parsed.connections,
        updatedAt: Date.now(),
        createdAt: Date.now(),
      };

      const mermaid = exportToMermaidClassDiagram(project);
      expect(mermaid).toContain('classDiagram');
      expect(mermaid).toContain('class UserService {');
      expect(mermaid).toContain('-string secretKey');
      expect(mermaid).toContain('#string internalToken');
      expect(mermaid).toContain('+string name');
      expect(mermaid).toContain('-hash() string');
      expect(mermaid).toContain('#validate(string token) boolean');
      expect(mermaid).toContain('+login(string username, string pass) boolean');
      expect(mermaid).toContain(
        'UserService ..> AuthService : "login() -> verify()"'
      );
    });

    it('exports interfaces, abstract classes, extends, implements, and various relation types', () => {
      const text = `
abstract class Animal
  public breathe(): void

interface Pet
  public play(): void

class Dog extends Animal implements Pet
  public bark(): void

ui DogView
  bind Dog
`;
      const parsed = parseOutline(text);
      const project: ArchitectureProject = {
        id: 'proj-poly',
        name: 'Polymorphism Project',
        rawOutlineText: text,
        classes: parsed.classes,
        uiComponents: parsed.uiComponents,
        tables: parsed.tables,
        apiRoutes: parsed.apiRoutes,
        events: parsed.events,
        states: parsed.states,
        connections: parsed.connections,
        updatedAt: Date.now(),
        createdAt: Date.now(),
      };

      // Add custom connections to test all edge types
      project.connections.push(
        {
          id: 'conn-call',
          sourceId: 'func-a',
          sourceMember: 'doA',
          targetId: 'func-b',
          targetMember: 'doB',
          type: 'call',
        },
        {
          id: 'conn-emit',
          sourceId: 'func-emitHandler',
          targetId: 'event-EventNotice',
          type: 'emit',
        },
        {
          id: 'conn-emits',
          sourceId: 'entity-service',
          targetId: 'event-done',
          type: 'emits',
        },
        {
          id: 'conn-dispatch',
          sourceId: 'func-dispatchHandler',
          targetId: 'state-AppState',
          type: 'dispatch',
        },
        {
          id: 'conn-query',
          sourceId: 'func-queryHandler',
          targetId: 'table-Records',
          type: 'query',
        },
        {
          id: 'conn-mutate',
          sourceId: 'func-mutateHandler',
          targetId: 'table-Records',
          type: 'mutate',
        },
        {
          id: 'conn-render',
          sourceId: 'ui-ParentUI',
          targetId: 'ui-DogView',
          type: 'render',
        },
        {
          id: 'conn-ignored',
          sourceId: 'table-users',
          targetId: 'table-teams',
          type: 'foreignKey',
        }
      );

      const mermaid = exportToMermaidClassDiagram(project);
      expect(mermaid).toContain('<<interface>>');
      expect(mermaid).toContain('Animal <|-- Dog : "extends"');
      expect(mermaid).toContain('Pet <|.. Dog : "implements"');
      expect(mermaid).toContain('UI_DogView ..> Dog : "binds"');
      expect(mermaid).toContain('a ..> b : "doA() -> doB()"');
      expect(mermaid).toContain('service ..> done : "emit"');
      expect(mermaid).toContain('emitHandler ..> EventNotice : "emit"');
      expect(mermaid).toContain('dispatchHandler ..> AppState : "dispatch"');
      expect(mermaid).toContain('queryHandler ..> Records : "query"');
      expect(mermaid).toContain('mutateHandler ..> Records : "mutate"');
      expect(mermaid).toContain('UI_ParentUI ..> UI_DogView : "render"');
    });
  });

  describe('exportToMermaidERDiagram', () => {
    it('exports tables, columns with PK/FK indicators, and foreignKey relations', () => {
      const text = `
db Users
  pk id: uuid
  fk teamId: Teams.id
  email: string

db Teams
  pk id: uuid
  name: string
`;
      const parsed = parseOutline(text);
      const project: ArchitectureProject = {
        id: 'proj-db',
        name: 'DB Project',
        rawOutlineText: text,
        classes: parsed.classes,
        uiComponents: parsed.uiComponents,
        tables: parsed.tables,
        apiRoutes: parsed.apiRoutes,
        events: parsed.events,
        states: parsed.states,
        connections: [
          ...parsed.connections,
          {
            id: 'conn-other',
            sourceId: 'other-1',
            targetId: 'other-2',
            type: 'binds',
          },
        ],
        updatedAt: Date.now(),
        createdAt: Date.now(),
      };

      const erDiagram = exportToMermaidERDiagram(project);
      expect(erDiagram).toContain('erDiagram');
      expect(erDiagram).toContain('Users {');
      expect(erDiagram).toContain('uuid id PK');
      expect(erDiagram).toContain('Teams.id teamId FK');
      expect(erDiagram).toContain('string email');
      expect(erDiagram).toContain('Teams ||--o{ Users : "references"');
    });

    it('returns empty erDiagram header when project has no tables', () => {
      const project: ArchitectureProject = {
        id: 'proj-empty',
        name: 'Empty Project',
        rawOutlineText: '',
        classes: [],
        uiComponents: [],
        tables: [],
        connections: [],
        updatedAt: Date.now(),
        createdAt: Date.now(),
      };

      expect(exportToMermaidERDiagram(project)).toBe('erDiagram');

      const projectWithoutTables: ArchitectureProject = {
        ...project,
        tables: undefined,
      };
      expect(exportToMermaidERDiagram(projectWithoutTables)).toBe('erDiagram');
    });
  });

  describe('exportToMermaidFlowchart', () => {
    it('exports flowchart subgraphs for UI, API, Services, DB, and Events with connections', () => {
      const text = `
class Service
  public run(): void

ui App
  ui Child
    bind Service

api /api/v1
db Database
event UserCreated
`;
      const parsed = parseOutline(text);
      const project: ArchitectureProject = {
        id: 'proj-2',
        name: 'Test Project',
        rawOutlineText: text,
        classes: parsed.classes,
        uiComponents: parsed.uiComponents,
        tables: parsed.tables,
        apiRoutes: parsed.apiRoutes,
        events: parsed.events,
        states: parsed.states,
        connections: [
          ...parsed.connections,
          {
            id: 'c-fk',
            sourceId: 'tbl-a',
            targetId: 'tbl-b',
            type: 'foreignKey',
          },
          {
            id: 'c-emit',
            sourceId: 'svc-1',
            targetId: 'evt-1',
            type: 'emit',
          },
          {
            id: 'c-emits',
            sourceId: 'svc-2',
            targetId: 'evt-2',
            type: 'emits',
          },
          {
            id: 'c-dispatch',
            sourceId: 'svc-1',
            targetId: 'st-1',
            type: 'dispatch',
          },
          {
            id: 'c-query',
            sourceId: 'svc-1',
            targetId: 'db-1',
            type: 'query',
          },
          {
            id: 'c-mutate',
            sourceId: 'svc-1',
            targetId: 'db-1',
            type: 'mutate',
          },
          {
            id: 'c-render',
            sourceId: 'ui-1',
            targetId: 'ui-2',
            type: 'render',
          },
          {
            id: 'c-inv-both',
            sourceId: 'a',
            targetId: 'b',
            type: 'invokes',
            sourceMember: 'send',
            targetMember: 'recv',
          },
          {
            id: 'c-inv-src',
            sourceId: 'a',
            targetId: 'b',
            type: 'invokes',
            sourceMember: 'sendOnly',
          },
          {
            id: 'c-inv-tgt',
            sourceId: 'a',
            targetId: 'b',
            type: 'invokes',
            targetMember: 'recvOnly',
          },
          {
            id: 'c-inv-none',
            sourceId: 'a',
            targetId: 'b',
            type: 'call',
          },
          {
            id: 'c-ignored',
            sourceId: 'x',
            targetId: 'y',
            type: 'inherits',
          },
        ],
        updatedAt: Date.now(),
        createdAt: Date.now(),
      };

      const flowchart = exportToMermaidFlowchart(project);
      expect(flowchart).toContain('flowchart TD');
      expect(flowchart).toContain('subgraph UI_Hierarchy');
      expect(flowchart).toContain('subgraph API_Routes');
      expect(flowchart).toContain('subgraph Services');
      expect(flowchart).toContain('subgraph Database');
      expect(flowchart).toContain('subgraph Events');
      expect(flowchart).toContain('-.->|binds|');
      expect(flowchart).toContain('==>|FK|');
      expect(flowchart).toContain('-.->|emit|');
      expect(flowchart).toContain('-.->|dispatch|');
      expect(flowchart).toContain('-.->|query|');
      expect(flowchart).toContain('-.->|mutate|');
      expect(flowchart).toContain('-->|render|');
      expect(flowchart).toContain('-->|"send -> recv"|');
      expect(flowchart).toContain('-->|"sendOnly"|');
      expect(flowchart).toContain('-->|"recvOnly"|');
      expect(flowchart).toContain('-->|"call"|');
    });

    it('returns empty flowchart header when project has no entities or connections', () => {
      const project: ArchitectureProject = {
        id: 'proj-empty',
        name: 'Empty Project',
        rawOutlineText: '',
        classes: [],
        uiComponents: [],
        tables: [],
        apiRoutes: [],
        events: [],
        connections: [],
        updatedAt: Date.now(),
        createdAt: Date.now(),
      };

      expect(exportToMermaidFlowchart(project)).toBe('flowchart TD');
    });
  });
});

describe('Mermaid Exporter with standalone functions', () => {
  const project = (() => {
    const parsed = parseOutline(`
class Svc
  run(): void
    call ::Tool

function helper(n: number): string
  call Svc.run

function Tool(): void
`);
    return {
      id: 'p',
      name: 'p',
      rawOutlineText: '',
      ...parsed,
      createdAt: 0,
      updatedAt: 0,
    } as ArchitectureProject;
  })();

  it('declares functions in the class diagram', () => {
    const out = exportToMermaidClassDiagram(project);
    expect(out).toContain(
      'class helper {\n        <<function>>\n        +helper(number n) string\n    }'
    );
    expect(out).toContain('helper ..> Svc : "helper() -> run()"');
    expect(out).toContain('Svc ..> Tool : "run() -> Tool()"');
  });

  it('declares functions in the flowchart', () => {
    const out = exportToMermaidFlowchart(project);
    expect(out).toContain('subgraph Functions ["Standalone Functions"]');
    expect(out).toContain('func-helper["helper() (function)"]');
    expect(out).toContain('func-helper -->|"helper -> run"| entity-Svc');
  });
});
