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
| `draftr listen` | Opens the draftr web app and prints the spec you send with **Send to Agent**. |

### Exit codes

| Code | Meaning |
| :--- | :--- |
| `0` | Success. For `check`, the spec has no errors. |
| `1` | `check` found errors, or a command failed (for example, `listen` timed out). |
| `2` | Invalid usage, such as an unknown command or option. |

### `listen` options

| Option | Default | Description |
| :--- | :--- | :--- |
| `-p, --port <port>` | `4318` | First loopback port to try. The command moves up if it's busy. |
| `-u, --url <url>` | `https://michaelsolati.github.io/draftr/` | draftr web app URL. You can also set `DRAFTR_URL`. |
| `--no-open` | | Don't launch a browser. |
| `-t, --timeout <seconds>` | `600` | Give up after this long. |

`listen` binds `127.0.0.1` only, rejects browser requests from any origin other than the draftr web app or `localhost` (requests with no `Origin` header, such as from `curl`, are accepted), and exits after one specification.
