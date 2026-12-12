---
id: web-app
title: Web application
sidebar_position: 1
---

# Web application

The draftr web application (`@draftr/web`) pairs a syntax-highlighted outline editor with an interactive visual canvas in your browser. Launch the hosted app at [michaelsolati.github.io/draftr](https://michaelsolati.github.io/draftr/) or run `npm run dev` locally.

## Core capabilities

The web application includes the following tools:

- **Quick-text outline editor**: CodeMirror 6 editor with `@draftr/theme` highlighting, context-aware autocomplete, live parser and linter diagnostics, clickable cross-reference chips, and Space-triggered typing shortcuts (`+ `, `- `, `# `, `-> `).
- **Interactive architecture canvas (`@draftr/canvas`)**: Renders all six domains (`class`, `ui`, `db`, `api`, `event`, `state`) with member handles, hybrid nested UI sub-flows, domain filter pills, Dagre auto-layout (`TB` and `LR`), a compact auto-fading minimap, inline class editing, and drag-to-wire connections.
- **Local IndexedDB workspace**: Persists multiple projects and custom node coordinates locally in your browser with instant project switching and hash-based project deep links (`/#/<projectId>`).
- **Mermaid and JSON export**: Copies or downloads Mermaid class diagrams, ER diagrams, flowcharts, and full JSON AST schemas.
- **Coding agent handoff**: Delivers the complete specification to any local coding agent via `POST http://localhost:<port>/api/agent/handoff`, or copies a `<draftr_specification>` XML prompt for remote or cloud agents.

## Keyboard shortcuts

Use the following shortcuts while authoring in the web application:

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+K` / `Cmd+K` | Open the command palette to insert entities, export, switch projects, or fit the canvas view. |
| `Ctrl+Enter` / `Cmd+Enter` | Save an inline class edit directly on a canvas card. |
| `Esc` | Cancel an inline class edit or close the active modal. |
