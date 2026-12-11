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

The skill supports two handoff modes:

- **Local coding agents**: Starts `scripts/bridge.js` (requires Node.js 22 or later; zero external dependencies) on `127.0.0.1:4318`, probing upward if that port is busy. It opens `https://michaelsolati.github.io/draftr/` in your browser, waits for you to click **Send to Agent**, and click **Send to Agent Bridge**, prints `AgentHandoffPayload` JSON to `stdout`, and stops immediately.
- **Remote or cloud environments**: Skips `scripts/bridge.js`. You open `https://michaelsolati.github.io/draftr/`, click **Send to Agent**, click **Copy Prompt**, and paste the `<draftr_specification>` block into your chat.

## Local development override

If you're testing against a local `@draftr/web` Vite dev server, set `DRAFTR_URL` to override the hosted GitHub Pages URL:

```bash
DRAFTR_URL=http://localhost:5173 node skills/draftr/scripts/bridge.js
```
