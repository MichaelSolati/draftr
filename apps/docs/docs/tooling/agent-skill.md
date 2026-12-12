---
id: agent-skill
title: Agent skill and handoff
sidebar_position: 3
---

# Agent skill and handoff

The universal `draftr` skill (`skills/draftr/`) lets coding agents open the draftr visual canvas in your browser and receive your finished architecture specification directly back in the conversation.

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
   - The agent starts `node <skill-dir>/scripts/bridge.js`, which binds strictly to `127.0.0.1` (default port `4318`, falling back dynamically if occupied) and opens `https://michaelsolati.github.io/draftr/?port=<port>`.
   - You design your system visually or textually, click **Send to Agent**, and click **Send to Agent Bridge**.
   - The bridge validates the request origin, prints the complete `AgentHandoffPayload` JSON to `stdout`, and shuts down cleanly.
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
