---
id: cli
title: Command-line tool
sidebar_position: 4
---

# Command-line tool

`@draftr/cli` parses, lints, and exports draftr specs from the terminal. It prints JSON and uses exit codes, so coding agents and CI jobs can use it as a feedback loop.

## Run it

Run it without installing:

```bash
npx @draftr/cli check architecture.draftr
```

Or install it so the `draftr` command is on your path:

```bash
npm install --global @draftr/cli
draftr check architecture.draftr
```

The CLI requires Node.js 22 or later.

## Commands

Pass `-` instead of a file to read the spec from stdin.

| Command | What it does |
| :--- | :--- |
| `draftr check <file>` | Parses and lints a spec. Prints `{ok, diagnostics, architectureIssues}`. |
| `draftr inspect <file>` | Prints the parsed entities, connections, issues, and Mermaid diagrams. |
| `draftr export <file> --format <format>` | Prints a diagram. Formats: `mermaid-class`, `mermaid-er`, `mermaid-flow`. |
| `draftr import <graph.json>` | Converts a graphify graph into a draftr skeleton. See [`import` options](#import-options). |
| `draftr listen` | Opens the draftr web app and prints the spec you send with **Send to Agent**. |

### Exit codes

| Code | Meaning |
| :--- | :--- |
| `0` | Success. For `check`, the spec has no errors. |
| `1` | `check` found errors, or a command failed (for example, `listen` timed out). |
| `2` | Invalid usage, such as an unknown command or option. |

### `import` options

`draftr import graphify-out/graph.json` turns a [graphify](https://github.com/safishamsi/graphify) code graph into draftr text. It works for any language graphify supports.

The graph holds names and relationships but no signatures, so the output is a skeleton:

- Classes and standalone functions, with `extends` and `call` lines between them (method to method, or `call ::function` to a function).
- Class properties from field references, such as `project: ArchitectureProject`. The name comes from the type, because the graph doesn't record field names.
- Method names typed `void`.
- Comments: a source anchor on every entity and method (`// path:L47`, or `// L47` for a method in its class's file), `// depends on` for class-level references, `// imports:` between files, and `// documented in` for docs that reference the entity.

Open each anchor, fill in the real types, then run `check`.

| Option | What it does |
| :--- | :--- |
| `-o, --output <file>` | Writes the spec to a file instead of stdout. |
| `--community <name...>` | Keeps only entities in these graphify communities. |
| `--path <prefix>` | Keeps only entities whose source file starts with this prefix. |
| `--group-by <file\|community>` | Sections the spec by source file (default) or graphify community. |
| `--include-external` | Lists third-party packages each section imports, as comments. |
| `--include-inferred` | Keeps semantic nodes and `INFERRED` links, which graphify didn't parse from source. |

Warnings, such as renamed duplicate names, go to stderr.

### `listen` options

| Option | Default | Description |
| :--- | :--- | :--- |
| `-p, --port <port>` | `4318` | First loopback port to try. The command moves up if it's busy. |
| `-u, --url <url>` | `https://michaelsolati.github.io/draftr/` | draftr web app URL. You can also set `DRAFTR_URL`. |
| `--no-open` | | Don't launch a browser. |
| `-t, --timeout <seconds>` | `600` | Give up after this long. |

`listen` binds `127.0.0.1` only, rejects browser requests from any origin other than the draftr web app or `localhost` (requests with no `Origin` header, such as from `curl`, are accepted), and exits after one specification.
