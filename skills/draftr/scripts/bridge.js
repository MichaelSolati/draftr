#!/usr/bin/env node

/**
 * @fileoverview Standalone loopback HTTP bridge for the draftr agent skill.
 *
 * Binds `127.0.0.1` on the first available port starting at `4318`, opens the
 * hosted draftr UI in the system browser, receives one `AgentHandoffPayload` on
 * `POST /api/agent/handoff`, writes that JSON to `stdout`, and exits.
 */

import {execFile} from 'node:child_process';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const DEFAULT_PORT = 4318;
export const MAX_PORT_ATTEMPTS = 50;
export const MAX_BODY_BYTES = 2 * 1024 * 1024;
export const DEFAULT_DRAFTR_URL = 'https://michaelsolati.github.io/draftr/';
export const HANDOFF_PATH = '/api/agent/handoff';

const MIN_USER_PORT = 1024;
const MAX_TCP_PORT = 65535;
const LOCALHOST_HOSTS = new Set(['localhost', '127.0.0.1']);

/**
 * Probes `127.0.0.1` ports sequentially and returns the first free TCP port.
 *
 * @param {number} [startPort=4318] First port to probe.
 * @param {number} [maxAttempts=50] Maximum consecutive ports to test before rejecting.
 * @returns {Promise<number>} First available loopback port.
 * @throws {Error} When no port is free within `maxAttempts`.
 */
export function findAvailablePort(
  startPort = DEFAULT_PORT,
  maxAttempts = MAX_PORT_ATTEMPTS
) {
  return new Promise((resolve, reject) => {
    let attempts = 0;

    function tryPort(port) {
      if (attempts >= maxAttempts) {
        reject(
          new Error(
            `No available port found in range ${startPort}–${startPort + maxAttempts - 1}`
          )
        );
        return;
      }
      attempts += 1;

      const probe = net.createServer();
      probe.once('error', () => tryPort(port + 1));
      probe.once('listening', () => probe.close(() => resolve(port)));
      probe.listen(port, '127.0.0.1');
    }

    tryPort(startPort);
  });
}

/**
 * Returns `true` if `origin` matches either `draftrUrl`'s origin or an `http:`
 * loopback server (`localhost` or `127.0.0.1`).
 *
 * @param {string} origin Value of the incoming HTTP `Origin` header.
 * @param {string} [draftrUrl] Configured draftr UI URL.
 * @returns {boolean} Whether the origin is permitted for CORS and handoff requests.
 */
export function isAllowedOrigin(origin, draftrUrl = DEFAULT_DRAFTR_URL) {
  try {
    const parsedOrigin = new URL(origin);
    if (
      parsedOrigin.protocol === 'http:' &&
      LOCALHOST_HOSTS.has(parsedOrigin.hostname)
    ) {
      return true;
    }
    const configured = new URL(draftrUrl);
    return parsedOrigin.origin === configured.origin;
  } catch {
    return false;
  }
}

/**
 * Parses bridge CLI flags (`--port`, `--url`, `--no-open`) and environment
 * overrides (`DRAFTR_URL`, `DRAFTR_NO_OPEN`). Invalid or privileged ports
 * outside `1024`–`65535` fall back to `DEFAULT_PORT`.
 *
 * @param {string[]} [argv=[]] Command-line arguments without the Node binary or script path.
 * @param {Record<string, string | undefined>} [env={}] Environment variable map.
 * @returns {{port: number, draftrUrl: string, noOpen: boolean}} Resolved runtime options.
 */
export function parseCliArgs(argv = [], env = {}) {
  let port = DEFAULT_PORT;
  let draftrUrl = env.DRAFTR_URL || DEFAULT_DRAFTR_URL;
  let noOpen = env.DRAFTR_NO_OPEN === '1' || env.DRAFTR_NO_OPEN === 'true';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--no-open') {
      noOpen = true;
    } else if (arg === '--port' && argv[i + 1]) {
      const candidate = Number(argv[i + 1]);
      if (
        Number.isInteger(candidate) &&
        candidate >= MIN_USER_PORT &&
        candidate <= MAX_TCP_PORT
      ) {
        port = candidate;
      }
      i += 1;
    } else if (arg === '--url' && argv[i + 1]) {
      draftrUrl = argv[i + 1];
      i += 1;
    }
  }

  return {port, draftrUrl, noOpen};
}

/**
 * Sets `?port=<port>` in `draftrUrl`'s query string when `port` differs from
 * `DEFAULT_PORT`, preserving any existing query parameters and hash route.
 *
 * @param {string} draftrUrl Base draftr web URL.
 * @param {number} port Bound loopback bridge port.
 * @returns {string} Launch URL for the browser.
 */
export function buildLaunchUrl(draftrUrl, port) {
  if (port === DEFAULT_PORT) {
    return draftrUrl;
  }
  try {
    const parsed = new URL(draftrUrl);
    parsed.searchParams.set('port', String(port));
    return parsed.toString();
  } catch {
    const separator = draftrUrl.includes('?') ? '&' : '?';
    return `${draftrUrl}${separator}port=${port}`;
  }
}

/**
 * Opens an `http:` or `https:` URL in the OS default browser via `execFile`
 * (no shell). Refuses other URL schemes and writes launch warnings to `stderr`.
 *
 * @param {string} url Target URL to open.
 * @param {object} [options] Optional platform and I/O overrides for testing.
 * @param {NodeJS.Platform} [options.platform] Platform identifier (`darwin`, `win32`, `linux`).
 * @param {(command: string, args: string[], callback: (err: Error | null) => void) => unknown} [options.launcher] Subprocess launcher function.
 * @param {{write: (chunk: string) => unknown}} [options.stderr] Warning output stream.
 */
export function openBrowser(url, options = {}) {
  const {
    platform = process.platform,
    launcher = execFile,
    stderr = process.stderr,
  } = options;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    stderr.write(`Warning: refused to open invalid URL: ${url}\n`);
    return;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    stderr.write(`Warning: refused to open unsupported URL scheme: ${url}\n`);
    return;
  }

  const command =
    platform === 'darwin' ? 'open' : platform === 'win32' ? 'cmd' : 'xdg-open';
  const args =
    platform === 'win32'
      ? ['/c', 'start', '', parsed.toString()]
      : [parsed.toString()];

  launcher(command, args, err => {
    if (err) {
      stderr.write(
        `Warning: could not open browser (${err.message}). Open ${parsed.toString()} manually, or use Send to Agent -> Copy Prompt if running remotely.\n`
      );
    }
  });
}

function sendJson(res, statusCode, body, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function applyCorsHeaders(req, res, draftrUrl) {
  const origin = req.headers.origin;
  if (!origin) {
    return true;
  }
  if (!isAllowedOrigin(origin, draftrUrl)) {
    return false;
  }
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  return true;
}

/**
 * Creates the HTTP server handling `OPTIONS` preflight (`204`) and
 * `POST /api/agent/handoff` (`200`), rejecting disallowed origins (`403`),
 * unknown paths (`404`), other HTTP methods (`405`), payloads over
 * `maxBodyBytes` (`413`), and malformed JSON or missing `rawOutlineText` (`400`).
 *
 * @param {object} [options] Server configuration.
 * @param {string} [options.draftrUrl] Allowed draftr host URL for CORS checks.
 * @param {number} [options.maxBodyBytes=2097152] Maximum accepted request body size in bytes.
 * @param {(payload: Record<string, unknown>) => void} [options.onReceive] Callback invoked after sending the `200` response.
 * @returns {http.Server} Unstarted Node.js HTTP server instance.
 */
export function createBridgeServer(options = {}) {
  const {
    draftrUrl = DEFAULT_DRAFTR_URL,
    maxBodyBytes = MAX_BODY_BYTES,
    onReceive = () => {},
  } = options;

  return http.createServer((req, res) => {
    if (!applyCorsHeaders(req, res, draftrUrl)) {
      sendJson(res, 403, {error: 'Origin not allowed'});
      return;
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
    if (pathname !== HANDOFF_PATH) {
      sendJson(res, 404, {error: 'Not found'});
      return;
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, {error: 'Method not allowed'});
      return;
    }

    const chunks = [];
    let totalBytes = 0;
    let payloadTooLarge = false;

    req.on('data', chunk => {
      if (payloadTooLarge) return;
      totalBytes += Buffer.byteLength(chunk);
      if (totalBytes > maxBodyBytes) {
        payloadTooLarge = true;
        sendJson(res, 413, {error: 'Payload too large'});
        // Drain remaining bytes so the client reads 413 cleanly instead of ECONNRESET.
        req.resume();
        return;
      }
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });

    req.on('end', () => {
      if (payloadTooLarge) return;
      const rawBody = Buffer.concat(chunks).toString('utf8');

      let payload;
      try {
        payload = JSON.parse(rawBody);
      } catch {
        sendJson(res, 400, {error: 'Invalid JSON body'});
        return;
      }

      if (
        typeof payload !== 'object' ||
        payload === null ||
        typeof payload.rawOutlineText !== 'string'
      ) {
        sendJson(res, 400, {
          error: 'Invalid handoff payload: rawOutlineText string is required',
        });
        return;
      }

      sendJson(
        res,
        200,
        {
          success: true,
          message: 'Specification received',
        },
        {Connection: 'close'}
      );
      onReceive(payload);
    });
  });
}

function closeServer(server, onClosed) {
  server.close(() => {
    onClosed();
  });
  // Drop Keep-Alive sockets so server.close() resolves immediately after the 200 response.
  if (typeof server.closeAllConnections === 'function') {
    server.closeAllConnections();
  }
}

/**
 * Starts the loopback bridge server, logs status to `stderr`, opens the browser
 * unless `noOpen` is `true`, and stops itself after writing the first valid
 * specification payload to `stdout`.
 *
 * @param {object} [options] Runtime and I/O options.
 * @param {number} [options.port=4318] Preferred starting loopback port.
 * @param {string} [options.draftrUrl] Hosted or overridden draftr UI URL.
 * @param {boolean} [options.noOpen=false] Skip launching the system browser.
 * @param {number} [options.maxBodyBytes=2097152] Maximum accepted body size in bytes.
 * @param {{write: (chunk: string) => unknown}} [options.stdout] Stream receiving the JSON payload.
 * @param {{write: (chunk: string) => unknown}} [options.stderr] Stream receiving status logs.
 * @param {(command: string, args: string[], callback: (err: Error | null) => void) => unknown} [options.launcher] Subprocess launcher function.
 * @returns {Promise<{port: number, launchUrl: string, server: http.Server, payloadPromise: Promise<Record<string, unknown>>}>} Active bridge session.
 */
export async function startBridge(options = {}) {
  const {
    port: requestedPort = DEFAULT_PORT,
    draftrUrl = DEFAULT_DRAFTR_URL,
    noOpen = false,
    maxBodyBytes = MAX_BODY_BYTES,
    stdout = process.stdout,
    stderr = process.stderr,
    launcher = execFile,
  } = options;

  const port = await findAvailablePort(requestedPort);
  const launchUrl = buildLaunchUrl(draftrUrl, port);

  let resolvePayload;
  const payloadPromise = new Promise(resolve => {
    resolvePayload = resolve;
  });

  let handled = false;
  const server = createBridgeServer({
    draftrUrl,
    maxBodyBytes,
    onReceive: payload => {
      if (handled) return;
      handled = true;
      stdout.write(`${JSON.stringify(payload)}\n`);
      closeServer(server, () => {
        resolvePayload(payload);
      });
    },
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });

  stderr.write(`draftr bridge listening on http://127.0.0.1:${port}\n`);
  stderr.write(`Opening: ${launchUrl}\n`);
  stderr.write('Waiting for specification from draftr UI...\n');

  if (!noOpen) {
    openBrowser(launchUrl, {launcher, stderr});
  }

  return {port, launchUrl, server, payloadPromise};
}

async function main() {
  try {
    const cliOptions = parseCliArgs(process.argv.slice(2), process.env);
    const session = await startBridge(cliOptions);

    const shutdown = () => {
      closeServer(session.server, () => process.exit(0));
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);

    await session.payloadPromise;
    process.exit(0);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Error: ${message}\n`);
    process.exit(1);
  }
}

const isEntrypoint =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  void main();
}
