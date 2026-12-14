---
id: agent-skill
title: Agent skill and handoff
sidebar_position: 3
---

# Agent skill and handoff

The universal `draftr` skill (`skills/draftr/`) lets coding agents write and validate draftr specs with the [`draftr` CLI](./cli.md), and receive a specification you design in the visual canvas directly in the conversation.

## Install the skill

Install `draftr` using the workflow supported by your coding agent:

- **Vercel Skills CLI (Codex, Antigravity, Cursor, Claude Code, and compatible agents):**

  ```bash
  npx skills add MichaelSolati/draftr
  ```

- **Claude Code plugin marketplace:** Register this repository as a marketplace (backed by `.claude-plugin/marketplace.json`) and install the `draftr` plugin.

## Handoff modes

The skill supports two delivery workflows depending on where your agent runs:

1. **Local loopback bridge (Claude Code, Codex CLI, Antigravity, Cursor)**:
   - The agent starts `npx @draftr/cli listen`, which binds strictly to `127.0.0.1` (default port `4318`, falling back dynamically if occupied) and opens `https://michaelsolati.github.io/draftr/?port=<port>`.
   - You design your system visually or textually, click **Send to Agent**, and click **Send to Agent Bridge**.
   - The command rejects browser requests from any origin other than the draftr web app or `localhost`. Requests with no `Origin` header, such as from `curl`, are accepted.
   - It prints the complete `AgentHandoffPayload` JSON to `stdout` and shuts down cleanly.
2. **Clipboard prompt (remote containers, SSH, cloud chat)**:
   - Open [michaelsolati.github.io/draftr](https://michaelsolati.github.io/draftr/), design your system, click **Send to Agent**, and click **Copy Prompt** to paste the XML `<draftr_specification>` block directly into the chat.

## Handoff payload schema

Both the HTTP bridge JSON payload and the clipboard XML prompt deliver the full parsed architecture specification:

```json
{
  "projectId": "default-project",
  "projectName": "draftr specification",
  "rawOutlineText": "class OrderService\n  public process(): void",
  "classes": [],
  "uiComponents": [],
  "tables": [],
  "apiRoutes": [],
  "events": [],
  "states": [],
  "functions": [],
  "connections": [],
  "architectureIssues": [],
  "mermaidClassDiagram": "classDiagram\n...",
  "mermaidERDiagram": "erDiagram\n...",
  "mermaidFlowchart": "flowchart TD\n...",
  "updatedAt": 1733980000000
}
```
