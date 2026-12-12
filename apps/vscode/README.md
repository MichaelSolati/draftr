# draftr VS Code extension

Author and inspect `.draftr` architecture specifications inside Visual Studio Code.

## Features

The extension includes the following capabilities:

- **Syntax highlighting**: TextMate grammar and light and dark semantic color themes generated from `@draftr/theme`.
- **Live diagnostics and quick fixes**: Real-time parser diagnostics, architectural lint checks (layer leaks, circular dependencies, missing targets, contract mismatches), and quick-fix actions for UI-to-database leaks.
- **Autocomplete, shortcuts, and hover**: Context-aware completions for entities, members, types, and verbs, Space-triggered line-start shortcuts (`+ ` → `public `, `- ` → `private `, `# ` → `protected `, `-> ` → `binds `/`call `), and Markdown hover cards for classes, tables, UI components, events, and state slices.
- **Navigation and outline**: Go-to-definition for entities and dotted member calls, hierarchical document symbols, and semantic token highlighting.
- **Live architecture diagram preview**: Open a beside-editor interactive diagram with `draftr: Open Architecture Diagram Preview` (`draftr.openPreview`) that updates as you edit and toggles between top-bottom (`TB`) and left-right (`LR`) Dagre layouts.

## Usage

Create or open any file with the `.draftr` extension:

```draftr
class AuthService
  login(creds: Credentials): Session
    call Database.query(creds.email)

db Users
  pk id: uuid
  unique email: string

ui Button

ui LoginForm
  binds AuthService
  render ui.Button
```

## Build and package

Run the following commands from the repository root to compile the extension bundle, webview assets, and themes or package a local `.vsix` archive:

```sh
npm run build --workspace=draftr-vscode
npm run package --workspace=draftr-vscode
```
