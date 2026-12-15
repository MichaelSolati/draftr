import {writeFileSync} from 'node:fs';

import {type GraphifyImportOptions, graphifyToDraftr} from '@draftr/core';
import {Command, InvalidArgumentError, Option} from 'commander';

import {DEFAULT_PORT, DEFAULT_URL, listen} from './listen';
import {analyze, MERMAID_FORMATS, readSpec} from './spec';

const print = (value: unknown) =>
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);

function parsePort(value: string): number {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new InvalidArgumentError('Port must be between 1024 and 65535.');
  }
  return port;
}

export function buildProgram(): Command {
  const program = new Command()
    .name('draftr')
    .description('Parse, lint, and export draftr architecture specifications.')
    .exitOverride();

  program
    .command('check')
    .description(
      'Parse and lint a spec. Exits 1 when errors remain. Prints JSON.'
    )
    .argument('<file>', 'path to a .draftr file, or - for stdin')
    .action((file: string) => {
      const {ok, diagnostics, architectureIssues} = analyze(readSpec(file));
      print({ok, diagnostics, architectureIssues});
      process.exitCode = ok ? 0 : 1;
    });

  program
    .command('inspect')
    .description('Print the full parsed spec, issues, and Mermaid diagrams.')
    .argument('<file>', 'path to a .draftr file, or - for stdin')
    .action((file: string) => {
      const {project, diagnostics, architectureIssues} = analyze(
        readSpec(file)
      );
      print({
        rawOutlineText: project.rawOutlineText,
        classes: project.classes,
        uiComponents: project.uiComponents,
        tables: project.tables,
        apiRoutes: project.apiRoutes,
        events: project.events,
        states: project.states,
        functions: project.functions,
        connections: project.connections,
        diagnostics,
        architectureIssues,
        mermaidClassDiagram: MERMAID_FORMATS['mermaid-class'](project),
        mermaidERDiagram: MERMAID_FORMATS['mermaid-er'](project),
        mermaidFlowchart: MERMAID_FORMATS['mermaid-flow'](project),
      });
    });

  program
    .command('export')
    .description('Print a Mermaid diagram for a spec.')
    .argument('<file>', 'path to a .draftr file, or - for stdin')
    .requiredOption(
      '-f, --format <format>',
      `one of: ${Object.keys(MERMAID_FORMATS).join(', ')}`
    )
    .action((file: string, {format}: {format: string}) => {
      if (!(format in MERMAID_FORMATS)) {
        throw new InvalidArgumentError(`Unknown format: ${format}`);
      }
      const {project} = analyze(readSpec(file));
      process.stdout.write(
        `${MERMAID_FORMATS[format as keyof typeof MERMAID_FORMATS](project)}\n`
      );
    });

  program
    .command('import')
    .description(
      'Convert a graphify graph.json into a draftr skeleton: classes, functions, extends, fields, calls, and source anchors. The graph has no types, so members return void.'
    )
    .argument('<file>', 'path to graphify graph.json, or - for stdin')
    .option('-o, --output <file>', 'write the spec to a file instead of stdout')
    .option('--community <name...>', 'keep only these graphify communities')
    .option(
      '--path <prefix>',
      'keep only entities whose source file starts with this prefix'
    )
    .addOption(
      new Option('--group-by <kind>', 'section the spec by file or community')
        .choices(['file', 'community'])
        .default('file')
    )
    .option('--include-external', 'list third-party imports as comments')
    .option(
      '--include-inferred',
      'keep semantic nodes and INFERRED links that graphify did not parse'
    )
    .action(
      (
        file: string,
        {output, ...options}: {output?: string} & GraphifyImportOptions
      ) => {
        const {text, warnings} = graphifyToDraftr(
          JSON.parse(readSpec(file)),
          options
        );
        for (const warning of warnings) {
          process.stderr.write(`warning: ${warning}\n`);
        }
        if (output) writeFileSync(output, text);
        else process.stdout.write(text);
      }
    );

  program
    .command('listen')
    .description(
      'Open the draftr UI and print the spec sent with "Send to Agent".'
    )
    .option('-p, --port <port>', 'first loopback port to try', parsePort)
    .option('-u, --url <url>', 'draftr UI URL', process.env.DRAFTR_URL)
    .option('--no-open', 'do not launch a browser')
    .option('-t, --timeout <seconds>', 'give up after this long', Number, 600)
    .action(async opts => {
      await listen({
        port: opts.port ?? DEFAULT_PORT,
        url: opts.url ?? DEFAULT_URL,
        open: opts.open,
        timeoutSeconds: opts.timeout,
      });
    });

  return program;
}
