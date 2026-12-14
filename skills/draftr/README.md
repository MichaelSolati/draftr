# draftr skill

The draftr skill connects your coding agent to [draftr](https://michaelsolati.github.io/draftr/), a visual architecture specification builder. Design your system in text or on the interactive canvas, then send the structured specification back to your agent.

## Install

Install the skill with the [Vercel skills CLI](https://github.com/vercel-labs/skills) across Claude Code, Codex, Antigravity, Cursor, and other compatible agents:

```bash
npx skills add MichaelSolati/draftr
```

To install only the `draftr` skill globally, run the following command:

```bash
npx skills add MichaelSolati/draftr --skill draftr -g
```

To install through the Claude Code plugin marketplace, run these commands:

```text
/plugin marketplace add MichaelSolati/draftr
/plugin install draftr@draftr
```

## How it works

The skill ships instructions only. It drives the [`@draftr/cli`](../../packages/cli) package through `npx`, so agents can write a spec, run `draftr check` until it passes, and inspect the parsed result. Node.js 22 or later is required.

For specs drawn in the visual editor, the skill supports two handoff modes:

- **Local coding agents**: run `draftr listen`, which binds `127.0.0.1` (port `4318`, probing upward if busy), opens `https://michaelsolati.github.io/draftr/`, waits for you to click **Send to Agent** and **Send to Agent Bridge**, prints the `AgentHandoffPayload` JSON to `stdout`, and exits.
- **Remote or cloud environments**: skip `listen`. Open the editor, click **Send to Agent**, click **Copy Prompt**, and paste the `<draftr_specification>` block into your chat.

## Local development override

If you're testing against a local `@draftr/web` Vite dev server, set `DRAFTR_URL` to override the hosted GitHub Pages URL:

```bash
DRAFTR_URL=http://localhost:5173 npx @draftr/cli listen
```
