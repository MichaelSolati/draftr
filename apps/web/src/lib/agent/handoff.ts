import {
  type ArchitectureProject,
  exportToMermaidClassDiagram,
  exportToMermaidFlowchart,
} from '@draftr/core';

const DEFAULT_BRIDGE_PORT = '4318';
const MIN_USER_PORT = 1024;
const MAX_TCP_PORT = 65535;

/** Structured specification payload sent to a coding agent bridge. */
export interface AgentHandoffPayload {
  projectId: string;
  projectName: string;
  rawOutlineText: string;
  classes: ArchitectureProject['classes'];
  uiComponents: ArchitectureProject['uiComponents'];
  connections: ArchitectureProject['connections'];
  mermaidClassDiagram: string;
  mermaidFlowchart: string;
  updatedAt: number;
}

/**
 * Extracts and validates the `port` query parameter for the local agent bridge.
 *
 * Accepts TCP ports in the non-privileged range `1024`–`65535` and falls back
 * to `4318` when the parameter is missing or malformed.
 *
 * @param search - URL query string (for example, `window.location.search`).
 * @returns Validated TCP port string.
 */
export function resolveBridgePort(search: string): string {
  const raw = new URLSearchParams(search).get('port');
  if (!raw || !/^\d{4,5}$/.test(raw)) {
    return DEFAULT_BRIDGE_PORT;
  }
  const num = Number(raw);
  if (num < MIN_USER_PORT || num > MAX_TCP_PORT) {
    return DEFAULT_BRIDGE_PORT;
  }
  return raw;
}

/**
 * Builds the JSON-serializable handoff payload for an architecture project,
 * including generated Mermaid class and flow diagrams.
 *
 * @param project - Active architecture project.
 * @returns Payload ready for clipboard formatting or HTTP bridge delivery.
 */
export function buildAgentHandoffPayload(
  project: ArchitectureProject
): AgentHandoffPayload {
  return {
    projectId: project.id,
    projectName: project.name,
    rawOutlineText: project.rawOutlineText,
    classes: project.classes,
    uiComponents: project.uiComponents,
    connections: project.connections,
    mermaidClassDiagram: exportToMermaidClassDiagram(project),
    mermaidFlowchart: exportToMermaidFlowchart(project),
    updatedAt: project.updatedAt,
  };
}

/**
 * Formats an architecture project as an XML-delimited prompt you can paste into
 * any coding agent.
 *
 * @param project - Active architecture project.
 * @returns XML prompt containing the raw outline, Mermaid diagrams, and JSON AST.
 */
export function formatClipboardPrompt(project: ArchitectureProject): string {
  const payload = buildAgentHandoffPayload(project);
  return `<draftr_specification project="${payload.projectName}">
<overview>
Implement this software system following the architecture graph, domain classes, method signatures, UI hierarchy, and invocation call paths specified below.
</overview>

<raw_outline>
${payload.rawOutlineText}
</raw_outline>

<mermaid_class_diagram>
${payload.mermaidClassDiagram}
</mermaid_class_diagram>

<mermaid_flowchart>
${payload.mermaidFlowchart}
</mermaid_flowchart>

<data_contract_json>
${JSON.stringify({classes: payload.classes, uiComponents: payload.uiComponents, connections: payload.connections}, null, 2)}
</data_contract_json>
</draftr_specification>`;
}

/**
 * Sends the project specification payload to a local coding agent bridge over HTTP POST.
 *
 * Never throws on network or HTTP failures; returns a status object instead.
 *
 * @param project - Active architecture project.
 * @param endpoint - Local bridge URL; defaults to `http://localhost:4318/api/agent/handoff`.
 * @returns Result indicating delivery status and a user-facing message.
 */
export async function sendHandoffToLocalBridge(
  project: ArchitectureProject,
  endpoint = `http://localhost:${DEFAULT_BRIDGE_PORT}/api/agent/handoff`
): Promise<{success: boolean; message: string}> {
  const payload = buildAgentHandoffPayload(project);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return {
        success: true,
        message: 'Specification sent to the local agent bridge.',
      };
    }
    return {
      success: false,
      message: `Bridge responded with status ${res.status}: ${res.statusText}`,
    };
  } catch (err) {
    return {
      success: false,
      message:
        err instanceof Error
          ? err.message
          : 'Unable to connect to the local agent bridge endpoint.',
    };
  }
}
