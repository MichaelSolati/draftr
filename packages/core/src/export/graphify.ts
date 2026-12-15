export interface GraphifyNode {
  id: string;
  label: string;
  file_type?: string;
  source_file?: string;
  source_location?: string;
  community_name?: string;
  _callable?: boolean;
  _callable_class?: boolean;
  _origin?: string;
}

export interface GraphifyLink {
  source: string;
  target: string;
  relation: string;
  context?: string;
  confidence?: string;
}

export interface GraphifyGraph {
  nodes: GraphifyNode[];
  links: GraphifyLink[];
}

export interface GraphifyImportOptions {
  /** Keep only entities whose graphify community name is listed. */
  community?: string[];
  /** Keep only entities whose source file starts with this prefix. */
  path?: string;
  /** Section the output by source file (default) or graphify community. */
  groupBy?: 'file' | 'community';
  /** List third-party packages each section imports, as comments. */
  includeExternal?: boolean;
  /** Keep semantic nodes and INFERRED links, which graphify did not parse. */
  includeInferred?: boolean;
}

export interface GraphifyImportResult {
  text: string;
  warnings: string[];
}

interface Entity {
  node: GraphifyNode;
  name: string;
  kind: 'class' | 'function';
}

interface Member {
  owner: string;
  name: string;
  node: GraphifyNode;
}

const CALL_RELATIONS = new Set(['calls', 'indirect_call', 'references']);
const IMPORT_RELATIONS = new Set(['imports', 'imports_from']);

function isGraph(value: unknown): value is GraphifyGraph {
  const graph = value as GraphifyGraph | null;
  return Array.isArray(graph?.nodes) && Array.isArray(graph?.links);
}

function identifier(label: string): string {
  const name = label
    .replace(/\(.*$/, '')
    .replace(/^\./, '')
    .replace(/\W+/g, '_')
    .replace(/^_+|_+$/g, '');
  return /^\d/.test(name) ? `_${name}` : name;
}

function fileStem(file: string | undefined): string {
  const base = (file ?? '').split('/').pop() ?? '';
  return identifier(base.replace(/\.[^.]+$/, ''));
}

function anchor(node: GraphifyNode, relativeTo?: string): string {
  const file = node.source_file === relativeTo ? '' : node.source_file ?? '';
  return `${file}${node.source_location ? `${file ? ':' : ''}${node.source_location}` : ''}`;
}

function addTo<K, V>(map: Map<K, Set<V>>, key: K, value: V) {
  map.set(key, (map.get(key) ?? new Set<V>()).add(value));
}

function sorted(values: Iterable<string> | undefined): string[] {
  return [...(values ?? [])].sort();
}

/**
 * Converts a graphify `graph.json` into a draftr outline. The graph carries
 * names and relationships but no signatures, so members are typed `void` and
 * every entity and member is anchored to its source location in a comment, so a
 * person or agent can fill in the types.
 */
export function graphifyToDraftr(
  graph: unknown,
  options: GraphifyImportOptions = {}
): GraphifyImportResult {
  if (!isGraph(graph)) {
    throw new Error(
      'Not a graphify graph: expected "nodes" and "links" arrays.'
    );
  }
  const {groupBy = 'file'} = options;
  const warnings: string[] = [];
  const byId = new Map(graph.nodes.map(n => [n.id, n]));
  const links = graph.links.filter(
    l => options.includeInferred || l.confidence !== 'INFERRED'
  );
  const groupOf = (n: GraphifyNode) =>
    (groupBy === 'file' ? n.source_file : n.community_name) ?? 'unknown';

  const candidates = graph.nodes
    .filter(
      n =>
        n.file_type === 'code' &&
        (n._callable_class ||
          (n._callable && !n.label.startsWith('.') && n.label.endsWith(')'))) &&
        (options.includeInferred || n._origin !== 'semantic') &&
        (!options.community?.length ||
          options.community.includes(n.community_name ?? '')) &&
        (!options.path || (n.source_file ?? '').startsWith(options.path))
    )
    .sort(
      (a, b) =>
        groupOf(a).localeCompare(groupOf(b)) ||
        a.label.localeCompare(b.label) ||
        a.id.localeCompare(b.id)
    );

  const entities = new Map<string, Entity>();
  const used = new Set<string>();
  for (const node of candidates) {
    let name = identifier(node.label);
    if (!name) {
      warnings.push(`Skipped "${node.label}": not a valid identifier.`);
      continue;
    }
    if (used.has(name)) {
      const suffixed = `${name}_${fileStem(node.source_file)}`;
      warnings.push(`Renamed duplicate "${name}" to "${suffixed}".`);
      name = suffixed;
      for (let i = 2; used.has(name); i++) name = `${suffixed}_${i}`;
    }
    used.add(name);
    entities.set(node.id, {
      node,
      name,
      kind: node._callable_class ? 'class' : 'function',
    });
  }

  const members = new Map<string, Member>();
  const membersOf = new Map<string, Member[]>();
  for (const link of links) {
    const owner = entities.get(link.source);
    const node = byId.get(link.target);
    if (link.relation !== 'method' || owner?.kind !== 'class' || !node) {
      continue;
    }
    const name = identifier(node.label);
    const list = membersOf.get(link.source) ?? [];
    if (!name || list.some(m => m.name === name)) continue;
    const member = {owner: owner.name, name, node};
    members.set(node.id, member);
    membersOf.set(link.source, [...list, member]);
  }

  const bases = new Map<string, string>();
  const calls = new Map<string, Set<string>>();
  const depends = new Map<string, Set<string>>();
  const fields = new Map<string, Set<string>>();
  const docs = new Map<string, Set<string>>();
  const files = new Map<string, Set<string>>();
  const imports = new Map<string, Set<string>>();
  const external = new Map<string, Set<string>>();

  /** Resolves a node to its entity name and the text a `call` line needs. */
  const resolve = (id: string) => {
    const member = members.get(id);
    const entity = entities.get(id);
    if (member) {
      return {
        entity: member.owner,
        key: `${member.owner}.${member.name}`,
        ref: `${member.owner}.${member.name}`,
      };
    }
    if (!entity) return undefined;
    return {
      entity: entity.name,
      key: entity.kind === 'function' ? entity.name : undefined,
      ref: entity.kind === 'function' ? `::${entity.name}` : undefined,
    };
  };

  for (const {node} of entities.values()) {
    if (node.source_file) addTo(files, groupOf(node), node.source_file);
  }

  for (const link of links) {
    const source = byId.get(link.source);
    const target = byId.get(link.target);
    if (!source || !target) continue;
    if (IMPORT_RELATIONS.has(link.relation) && source.source_file) {
      if (target.file_type === 'concept') {
        addTo(external, source.source_file, target.label);
      } else if (
        target.source_file &&
        target.source_file !== source.source_file
      ) {
        addTo(imports, source.source_file, target.source_file);
      }
    } else if (link.relation === 'extends') {
      const base = entities.get(link.target);
      const child = entities.get(link.source);
      if (!child || !base) continue;
      if (bases.has(link.source)) {
        warnings.push(
          `"${child.name}" has several bases; kept "${bases.get(link.source)}".`
        );
      } else {
        bases.set(link.source, base.name);
      }
    } else if (
      link.relation === 'references' &&
      source.file_type === 'document'
    ) {
      if (entities.has(link.target) && source.source_file) {
        addTo(docs, link.target, source.source_file);
      }
    } else if (CALL_RELATIONS.has(link.relation)) {
      const from = resolve(link.source);
      const to = resolve(link.target);
      if (!from || !to || from.entity === to.entity) continue;
      const fromEntity = entities.get(link.source);
      if (
        link.context === 'field' &&
        fromEntity?.kind === 'class' &&
        entities.get(link.target)?.kind === 'class'
      ) {
        addTo(fields, link.source, to.entity);
      } else if (from.key && to.ref) {
        addTo(calls, from.key, to.ref);
      } else {
        addTo(depends, from.entity, to.entity);
      }
    }
  }

  const lines: string[] = [];
  let group: string | undefined;
  for (const {node, name, kind} of entities.values()) {
    if (groupOf(node) !== group) {
      group = groupOf(node);
      if (lines.length) lines.push('');
      lines.push(`// ${groupBy}: ${group}`);
      const groupFiles = files.get(group) ?? new Set<string>();
      const others = new Set<string>();
      const packages = new Set<string>();
      for (const file of groupFiles) {
        for (const i of imports.get(file) ?? []) {
          if (!groupFiles.has(i)) others.add(i);
        }
        for (const p of external.get(file) ?? []) packages.add(p);
      }
      if (others.size) lines.push(`// imports: ${sorted(others).join(', ')}`);
      if (options.includeExternal && packages.size) {
        lines.push(`// external: ${sorted(packages).join(', ')}`);
      }
    }
    lines.push('');
    lines.push(`// ${anchor(node)}`);
    if (docs.has(node.id)) {
      lines.push(`// documented in ${sorted(docs.get(node.id)).join(', ')}`);
    }
    const base = bases.get(node.id);
    const header =
      kind === 'class' ? `class ${name}` : `function ${name}(): void`;
    lines.push(`${header}${base ? ` extends ${base}` : ''}`);
    for (const dep of sorted(depends.get(name))) {
      lines.push(`  // depends on ${dep}`);
    }
    const ownCalls = (key: string, indent: string) => {
      for (const ref of sorted(calls.get(key))) {
        lines.push(`${indent}call ${ref}`);
      }
    };
    if (kind === 'function') {
      ownCalls(name, '  ');
      continue;
    }
    for (const type of sorted(fields.get(node.id))) {
      const prop = identifier(type);
      lines.push(`  ${prop.charAt(0).toLowerCase()}${prop.slice(1)}: ${type}`);
    }
    for (const member of membersOf.get(node.id) ?? []) {
      lines.push(`  // ${anchor(member.node, node.source_file)}`);
      lines.push(`  ${member.name}(): void`);
      ownCalls(`${name}.${member.name}`, '    ');
    }
  }
  return {text: lines.length ? `${lines.join('\n').trim()}\n` : '', warnings};
}
