# @draftr/core

`@draftr/core` provides the core abstract syntax tree (AST) data structures, entity models, Lezer grammar, and outline parser for draftr, a declarative architecture specification language.

## Installation

Install `@draftr/core` using your preferred package manager:

```sh
npm install @draftr/core
```

## Get started

### Parse architecture outlines

Use `parseOutline` to convert draftr outline syntax into a strongly typed architecture AST:

```ts
import {parseOutline} from '@draftr/core';

const outline = `
ui Storefront
  binds CartState
  render ProductGrid

state CartState
  items: CartItem[]
  action checkout: Promise<void>

class OrderService
  createOrder(cart: CartState): Order
    query OrdersTable.insert
    emit EventBus.OrderCreated

db OrdersTable
  pk id: string
  total: number
`;

const result = parseOutline(outline);

console.log(result.classes);
console.log(result.uiComponents);
console.log(result.tables);
console.log(result.connections);
```

### Lint architecture models

Use `lintArchitecture` to analyze project entities for domain boundary leaks, cyclic dependencies, unresolved references, and contract violations:

```ts
import {lintArchitecture, type ArchitectureProject} from '@draftr/core';

const issues = lintArchitecture(project);
for (const issue of issues) {
  console.log(`[${issue.severity.toUpperCase()}] ${issue.title}: ${issue.description}`);
}
```

### Export to Mermaid diagrams

Export architecture projects to Mermaid class diagrams, entity-relationship (ER) diagrams, or flowchart diagrams:

```ts
import {
  exportToMermaidClassDiagram,
  exportToMermaidERDiagram,
  exportToMermaidFlowchart,
  type ArchitectureProject,
} from '@draftr/core';

// Generate a Mermaid class diagram
const classDiagram = exportToMermaidClassDiagram(project);

// Generate a Mermaid ER diagram for database tables and foreign keys
const erDiagram = exportToMermaidERDiagram(project);

// Generate a Mermaid flowchart diagram of components, services, and connections
const flowchart = exportToMermaidFlowchart(project);
```

### Use AST types

Import AST types to represent architectural entities and relationships in your tools:

```ts
import type {ArchitectureProject, ClassSpec, TableSpec} from '@draftr/core';

const project: ArchitectureProject = {
  id: 'order-system',
  name: 'Order Processing System',
  rawOutlineText: '',
  classes: [],
  uiComponents: [],
  tables: [],
  apiRoutes: [],
  events: [],
  states: [],
  connections: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
};
```

## What's included

- **AST parser (`src/parser/`)**: Lezer-backed syntax parser that converts draftr outlines into typed AST models, resolves relational connection edges across entities, and collects non-blocking syntax diagnostics.
- **Architectural linter (`src/linter/`)**: Static rules engine that detects architectural violations, layer boundary leaks (such as UI components directly querying database tables), circular dependencies and inheritance chains, unresolved call targets, and unimplemented interface contracts.
- **Mermaid exporters (`src/export/`)**: Serializers for transforming architecture projects into standard Mermaid syntax: class diagrams for object models, ER diagrams for database schemas, and flowcharts for end-to-end component trees and interactions.
- **AST schema and types (`src/types/`)**: Strongly typed interfaces defining draftr domain entities:
  - `ClassSpec`: Service classes, interfaces, and methods.
  - `TableSpec`: Database tables, columns, and foreign keys.
  - `ApiRouteSpec`: HTTP endpoints and request/response contracts.
  - `EventSpec` & `StateSpec`: Event streams, message brokers, and state stores.
  - `UIComponentSpec`: User interface hierarchies and event bindings.
  - `ConnectionEdge`: Semantic relationships (`invokes`, `queries`, `emits`, `renders`, `binds`).
  - `ArchitectureProject`: Complete top-level project model.
  - `ParseResult` & `ParseContext`: Parser result models and diagnostic metadata.
- **Lezer grammar (`src/grammar/`)**: Lezer lexical grammar and tokenizer for CodeMirror syntax highlighting and parsing. Available from the subpath export `@draftr/core/grammar`.

## License

[MIT](https://github.com/MichaelSolati/draftr/blob/main/LICENSE.md)
