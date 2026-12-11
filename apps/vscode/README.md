# draftr VS Code extension

Author and inspect `.draftr` architecture specifications inside Visual Studio Code.

## Features

The extension includes the following capabilities:

- **Syntax highlighting**: TextMate grammar and light and dark semantic color themes for `.draftr` files.
- **Indentation and editor support**: Comment toggling, bracket pairing, and indentation rules for multi-level outlines.
- **Language intelligence and preview**: Diagnostics, completions, hover, navigation, and an interactive architecture preview panel.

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
