# `@draftr/canvas`

Shared React Flow architecture diagram renderer, custom entity nodes, and Dagre auto-layout engine used by `@draftr/web` and the VS Code extension (`apps/vscode`).

## Usage

Import the canvas component and compiled stylesheet:

```tsx
import '@draftr/canvas/styles.css';

import {ArchitectureCanvas} from '@draftr/canvas';
```

## Exports

- `ArchitectureCanvas`: Interactive diagram with domain filters, `Auto Layout` (`TB` / `LR`), `Center to Content`, `Focus`, compact auto-fading `MiniMap`, theme-matched `Controls`, and optional inline-editor and context-menu slots.
- `buildCanvasNodes`, `buildCanvasEdges`, `ALL_DOMAINS`, `getEdgeVisualStyle`, `resolveMemberHandle`: Graph transformation helpers with hybrid UI sub-flow nesting and ID deduplication.
- `computeAutoLayout`: Dagre layout calculator that preserves nested UI sub-flow coordinates.
- `ReferencedChips`: Clickable cross-reference chips for referenced entities and members.
- `ClassNode`, `UINode`, `TableNode`, `ApiNode`, `EventNode`, `StateNode`: Six domain-specific XYFlow node components.
