import type {ArchitectureProject, Visibility} from '../types';

function formatVisibility(visibility?: Visibility): string {
  if (visibility === 'private') {
    return '-';
  }
  if (visibility === 'protected') {
    return '#';
  }
  return '+';
}

export function exportToMermaidClassDiagram(
  project: ArchitectureProject
): string {
  const lines: string[] = ['classDiagram'];

  for (const cls of project.classes) {
    lines.push(`    class ${cls.name} {`);
    if (cls.kind === 'interface') {
      lines.push('        <<interface>>');
    }
    for (const prop of cls.properties) {
      const vis = formatVisibility(prop.visibility);
      lines.push(`        ${vis}${prop.type} ${prop.name}`);
    }
    for (const meth of cls.methods) {
      const vis = formatVisibility(meth.visibility);
      const paramStr = meth.parameters
        .map(p => `${p.type} ${p.name}`)
        .join(', ');
      lines.push(`        ${vis}${meth.name}(${paramStr}) ${meth.returnType}`);
    }
    lines.push('    }');
  }

  for (const fn of project.functions ?? []) {
    const vis = formatVisibility(fn.visibility);
    const paramStr = fn.parameters.map(p => `${p.type} ${p.name}`).join(', ');
    lines.push(
      `    class ${fn.name} {`,
      '        <<function>>',
      `        ${vis}${fn.name}(${paramStr}) ${fn.returnType}`,
      '    }'
    );
  }

  // Relations
  for (const conn of project.connections) {
    if (
      (conn.type === 'invokes' || conn.type === 'call') &&
      conn.sourceMember &&
      (conn.targetMember || conn.targetId.startsWith('func-'))
    ) {
      const sourceName = conn.sourceId.replace(/^(entity-|api-|func-)/, '');
      const targetName = conn.targetId.replace(/^(entity-|func-)/, '');
      const target = conn.targetMember ?? targetName;
      // An endpoint ("POST /orders") is not a method, so it takes no parentheses.
      const targetLabel = target.includes(' ') ? target : `${target}()`;
      lines.push(
        `    ${sourceName} ..> ${targetName} : "${conn.sourceMember}() -> ${targetLabel}"`
      );
    } else if (conn.type === 'binds') {
      const sourceName = conn.sourceId.replace(/^ui-/, 'UI_');
      const targetName = conn.targetId.replace(/^(entity-|func-)/, '');
      lines.push(`    ${sourceName} ..> ${targetName} : "binds"`);
    } else if (conn.type === 'inherits') {
      const sourceName = conn.sourceId.replace(/^entity-/, '');
      const targetName = conn.targetId.replace(/^entity-/, '');
      lines.push(`    ${targetName} <|-- ${sourceName} : "extends"`);
    } else if (conn.type === 'implements') {
      const sourceName = conn.sourceId.replace(/^entity-/, '');
      const targetName = conn.targetId.replace(/^entity-/, '');
      lines.push(`    ${targetName} <|.. ${sourceName} : "implements"`);
    } else if (conn.type === 'emit' || conn.type === 'emits') {
      const sourceName = conn.sourceId.replace(/^(entity-|func-|ui-)/, '');
      const targetName = conn.targetId.replace(
        /^(entity-|func-|ui-|event-)/,
        ''
      );
      lines.push(`    ${sourceName} ..> ${targetName} : "emit"`);
    } else if (conn.type === 'dispatch') {
      const sourceName = conn.sourceId.replace(/^(entity-|func-)/, '');
      const targetName = conn.targetId.replace(/^(state-)/, '');
      lines.push(`    ${sourceName} ..> ${targetName} : "dispatch"`);
    } else if (conn.type === 'query' || conn.type === 'mutate') {
      const sourceName = conn.sourceId.replace(/^(entity-|func-)/, '');
      const targetName = conn.targetId.replace(/^(table-)/, '');
      lines.push(`    ${sourceName} ..> ${targetName} : "${conn.type}"`);
    } else if (conn.type === 'render') {
      const sourceName = conn.sourceId.replace(/^(ui-)/, 'UI_');
      const targetName = conn.targetId.replace(/^(ui-)/, 'UI_');
      lines.push(`    ${sourceName} ..> ${targetName} : "render"`);
    }
  }

  return lines.join('\n');
}

export function exportToMermaidERDiagram(project: ArchitectureProject): string {
  const lines: string[] = ['erDiagram'];

  if (project.tables && project.tables.length > 0) {
    for (const tbl of project.tables) {
      lines.push(`    ${tbl.name} {`);
      for (const col of tbl.columns) {
        const keyTag = col.isPrimary ? 'PK' : col.isForeignKey ? 'FK' : '';
        lines.push(`        ${col.type} ${col.name} ${keyTag}`.trimEnd());
      }
      lines.push('    }');
    }

    // Foreign key relations
    for (const conn of project.connections) {
      if (conn.type === 'foreignKey') {
        const sourceTbl = conn.sourceId.replace(/^table-/, '');
        const targetTbl = conn.targetId.replace(/^table-/, '');
        lines.push(`    ${targetTbl} ||--o{ ${sourceTbl} : "references"`);
      }
    }
  }

  return lines.join('\n');
}

export function exportToMermaidFlowchart(project: ArchitectureProject): string {
  const lines: string[] = ['flowchart TD'];

  // UI tree
  if (project.uiComponents.length > 0) {
    lines.push('    subgraph UI_Hierarchy ["UI Component Tree"]');
    for (const ui of project.uiComponents) {
      lines.push(`        ${ui.id}["${ui.name}"]`);
      if (ui.parentId) {
        lines.push(`        ${ui.parentId} --> ${ui.id}`);
      }
    }
    lines.push('    end');
  }

  // API Routes
  if (project.apiRoutes && project.apiRoutes.length > 0) {
    lines.push('    subgraph API_Routes ["API Routes"]');
    for (const r of project.apiRoutes) {
      lines.push(`        ${r.id}["${r.path}"]`);
    }
    lines.push('    end');
  }

  // Classes / Services
  if (project.classes.length > 0) {
    lines.push('    subgraph Services ["Logic Entities"]');
    for (const cls of project.classes) {
      lines.push(`        ${cls.id}["${cls.name} (${cls.kind})"]`);
    }
    lines.push('    end');
  }

  if (project.functions && project.functions.length > 0) {
    lines.push('    subgraph Functions ["Standalone Functions"]');
    for (const fn of project.functions) {
      lines.push(`        ${fn.id}["${fn.name}() (function)"]`);
    }
    lines.push('    end');
  }

  // Database Tables
  if (project.tables && project.tables.length > 0) {
    lines.push('    subgraph Database ["Database Tables"]');
    for (const tbl of project.tables) {
      lines.push(`        ${tbl.id}[("Table: ${tbl.name}")]`);
    }
    lines.push('    end');
  }

  // Events
  if (project.events && project.events.length > 0) {
    lines.push('    subgraph Events ["Event Stream"]');
    for (const ev of project.events) {
      lines.push(`        ${ev.id}{{"Event: ${ev.name}"}}`);
    }
    lines.push('    end');
  }

  // Connections
  for (const conn of project.connections) {
    if (conn.type === 'binds') {
      lines.push(`    ${conn.sourceId} -.->|binds| ${conn.targetId}`);
    } else if (conn.type === 'foreignKey') {
      lines.push(`    ${conn.sourceId} ==>|FK| ${conn.targetId}`);
    } else if (conn.type === 'emits' || conn.type === 'emit') {
      lines.push(`    ${conn.sourceId} -.->|emit| ${conn.targetId}`);
    } else if (conn.type === 'dispatch') {
      lines.push(`    ${conn.sourceId} -.->|dispatch| ${conn.targetId}`);
    } else if (conn.type === 'query' || conn.type === 'mutate') {
      lines.push(`    ${conn.sourceId} -.->|${conn.type}| ${conn.targetId}`);
    } else if (conn.type === 'render') {
      lines.push(`    ${conn.sourceId} -->|render| ${conn.targetId}`);
    } else if (conn.type === 'invokes' || conn.type === 'call') {
      const label =
        conn.sourceMember && conn.targetMember
          ? `${conn.sourceMember} -> ${conn.targetMember}`
          : conn.sourceMember || conn.targetMember || 'call';
      lines.push(`    ${conn.sourceId} -->|"${label}"| ${conn.targetId}`);
    }
  }

  return lines.join('\n');
}
