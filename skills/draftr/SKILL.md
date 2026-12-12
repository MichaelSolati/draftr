---
name: draftr
description: >
  Launch the draftr visual architecture builder and receive the resulting
  specification back in this conversation. Use when you want to design
  software architecture visually — classes, services, UI components,
  database tables, API routes, events, and client state — before
  implementing. Opens https://michaelsolati.github.io/draftr/ in the browser;
  design your system, then click "Send to Agent" to return the spec here.
license: MIT
compatibility: "Local bridge mode requires Node.js >=22. Remote/chat clipboard mode requires no runtime."
metadata:
  author: Michael Solati
  version: "0.0.2"
---

# draftr

[draftr](https://michaelsolati.github.io/draftr/) pairs a structured text editor with an interactive visual canvas. You write an architecture specification in the draftr domain-specific language (DSL), and the canvas renders it as a live graph.

Run the bridge script from this skill directory:

```bash
node <skill-dir>/scripts/bridge.js
```

`<skill-dir>` is the folder that contains this `SKILL.md`. Use its absolute path.

## Choose the handoff mode

### Local coding agent (Claude Code, Codex CLI, Antigravity, Cursor)

If you have local terminal access on the user's machine, use the loopback bridge:

1. Start a background task or subagent that runs `node <skill-dir>/scripts/bridge.js` and returns its complete `stdout`. Don't exit early; the server stays up until the user sends a specification, then closes itself.
2. Tell the user right away:

   > draftr is opening in your browser at https://michaelsolati.github.io/draftr/. Design your architecture in the editor or canvas, then click **Send to Agent**, and click **Send to Agent Bridge** to return the specification here.

3. When the bridge exits with code `0`, parse its `stdout` as JSON (`AgentHandoffPayload`) and follow [Process the specification](#process-the-specification).

### Remote, headless, or cloud sandbox (SSH, remote container, cloud chat)

If the agent runs on a remote host or container whose `127.0.0.2` loopback can't receive requests from the user's browser, use clipboard handoff:

1. Don't run `scripts/bridge.js`.
2. Send the user to [draftr](https://michaelsolati.github.io/draftr/) (optionally include a starter `.draftr` outline drafted from `references/dsl-reference.md`).
3. Ask the user to design their system, click **Send to Agent**, click **Copy Prompt**, and paste the `<draftr_specification>` block back into the conversation.
4. Parse the pasted XML specification and follow [Process the specification](#process-the-specification).

## DSL syntax reference

Read `references/dsl-reference.md` on demand when you need to draft, review, or edit `.draftr` syntax for logic entities, UI components, database tables, REST API routes, events, or client state slices.

## Process the specification

The bridge prints `AgentHandoffPayload` JSON to `stdout`. **Copy Prompt** provides the same fields inside a `<draftr_specification>` XML block:

```json
{
  "projectId": "...",
  "projectName": "...",
  "rawOutlineText": "...",
  "classes": [],
  "uiComponents": [],
  "tables": [],
  "apiRoutes": [],
  "events": [],
  "states": [],
  "functions": [],
  "connections": [],
  "architectureIssues": [],
  "mermaidClassDiagram": "...",
  "mermaidERDiagram": "...",
  "mermaidFlowchart": "...",
  "updatedAt": 1234567890
}
```

The payload includes these fields:

- `rawOutlineText`: Authoritative draftr DSL source text.
- `classes`, `functions`: Parsed class, interface, abstract class, type, and standalone function definitions with members, visibility, `superClass`, and `interfaces`.
- `uiComponents`: UI hierarchy with single-owner parent/child nesting, shared `renderedComponents`, and `boundLogicEntities`.
- `tables`, `apiRoutes`, `events`, `states`: Parsed relational tables, REST endpoints, event topics, and client state slices.
- `connections` and `architectureIssues`: Graph edges (`invokes`, `binds`, `render`, `inherits`, `implements`, `foreignKey`, `emits`, `query`, `mutate`) plus architectural linter diagnostics.
- `mermaidClassDiagram`, `mermaidERDiagram`, and `mermaidFlowchart`: Generated Mermaid diagrams for documentation.

After you receive the specification, complete these steps:

1. Confirm the architecture with the user and resolve any ambiguities.
2. Confirm implementation preferences (language, framework, testing strategy, and folder layout).
3. Implement the system following the declared entities, method signatures, UI hierarchy, and connections.
