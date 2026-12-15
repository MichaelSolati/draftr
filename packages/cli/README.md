# @draftr/cli

Parse, lint, and export [draftr](https://michaelsolati.github.io/draftr/) architecture specs from the terminal. The CLI prints JSON and uses exit codes, so coding agents and CI jobs can use it as a feedback loop.

Requires Node.js 22 or later.

## Usage

Run it without installing:

```bash
npx @draftr/cli check architecture.draftr
```

Or install it so the `draftr` command is on your path:

```bash
npm install --global @draftr/cli
draftr check architecture.draftr
```

## Commands

Pass `-` instead of a file to read the spec from stdin.

| Command | What it does |
| :--- | :--- |
| `draftr check <file>` | Parses and lints a spec. Prints `{ok, diagnostics, architectureIssues}`. |
| `draftr inspect <file>` | Prints the parsed entities, connections, issues, and Mermaid diagrams. |
| `draftr export <file> --format <format>` | Prints a diagram. Formats: `mermaid-class`, `mermaid-er`, `mermaid-flow`. |
| `draftr import <graph.json>` | Converts a [graphify](https://github.com/safishamsi/graphify) graph into a draftr skeleton with source anchors. Options: `-o`, `--community`, `--path`, `--group-by file\|community`, `--include-external`, `--include-inferred`. Types are not in the graph, so fill them in. |
| `draftr listen` | Opens the draftr web app and prints the spec you send with **Send to Agent**. |

Exit codes: `0` success, `1` the spec has errors or the command failed, `2` invalid usage.

## Documentation

See the [command-line tool guide](https://michaelsolati.github.io/draftr/docs/tooling/cli) for the `listen` options and security behavior, and the [draftr syntax reference](https://michaelsolati.github.io/draftr/docs/reference/quick-reference).
