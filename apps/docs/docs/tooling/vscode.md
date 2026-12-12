---
id: vscode
title: VS Code extension
sidebar_position: 2
---

# VS Code extension

The draftr VS Code extension (`MichaelSolati.draftr`) provides syntax highlighting, architectural linting, language navigation, shared typing shortcuts, and a live beside-editor architecture diagram preview for `.draftr` files.

## Features

### Interactive architecture preview

The preview panel renders the exact same `@draftr/canvas` React Flow renderer used in the web application:

- **Live diagram sync**: Updates beside your `.draftr` editor as you type across all six domains (`class`, `ui`, `db`, `api`, `event`, `state`), showing methods, properties, database columns, API endpoints, events, and state slices.
- **Layout and filtering**: Includes domain filter pills, Dagre auto-layout (`TB` and `LR`), `Center to Content`, `Focus`, theme-matched controls, and a compact auto-fading minimap.
- **Automatic theme sync**: Follows your active VS Code light or dark workbench theme automatically.
- **Access**: Click the preview icon in the editor title bar or run **draftr: Open Architecture Diagram Preview** (`draftr.openPreview`).

### Language intelligence and themes

- **Syntax and semantic highlighting**: TextMate grammar plus `draftr Dark` and `draftr Light` semantic color themes generated directly from `@draftr/theme`.
- **Live diagnostics and quick fixes**: Surfaces parser errors and architectural lint rules (UI-to-database leaks, circular inheritance, missing targets, contract mismatches) in the Problems panel with lightbulb quick fixes.
- **Autocomplete and typing shortcuts**: Provides context-aware completions and Space-triggered shortcut expansion (`+ ` → `public `, `- ` → `private `, `# ` → `protected `, `-> ` → `binds `/`call `) enabled automatically for `.draftr` files.
- **Navigation and outline**: Supports Go to Definition (`F12`), Markdown hover cards, and hierarchical Document Symbols in the Outline view and breadcrumbs.

## Commands

| Command | Identifier | Description |
| :--- | :--- | :--- |
| `draftr: Open Architecture Diagram Preview` | `draftr.openPreview` | Opens the live interactive diagram preview beside your `.draftr` document. |
