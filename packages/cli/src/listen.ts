import type {Server} from 'node:http';

import {serve} from '@hono/node-server';
import getPort, {portNumbers} from 'get-port';
import {Hono} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import {cors} from 'hono/cors';
import open from 'open';

export const DEFAULT_PORT = 4318;
export const DEFAULT_URL = 'https://michaelsolati.github.io/draftr/';
const MAX_PORT_ATTEMPTS = 50;
const MAX_BODY_BYTES = 2 * 1024 * 1024;

function isAllowedOrigin(origin: string, draftrUrl: string): boolean {
  try {
    const {protocol, hostname, origin: parsed} = new URL(origin);
    return (
      (protocol === 'http:' && ['localhost', '127.0.0.1'].includes(hostname)) ||
      parsed === new URL(draftrUrl).origin
    );
  } catch {
    return false;
  }
}

/** Builds the handoff endpoint; `onReceive` runs once per valid payload. */
export function createApp(
  draftrUrl: string,
  onReceive: (payload: Record<string, unknown>) => void
): Hono {
  const app = new Hono();

  app.use('/api/agent/handoff', async (c, next) => {
    const origin = c.req.header('origin');
    if (origin && !isAllowedOrigin(origin, draftrUrl)) {
      return c.json({error: 'Origin not allowed'}, 403);
    }
    await next();
  });
  app.use(
    '/api/agent/handoff',
    cors({origin: origin => origin, allowMethods: ['POST', 'OPTIONS']}),
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: c => c.json({error: 'Payload too large'}, 413),
    })
  );
  app.post('/api/agent/handoff', async c => {
    const payload = (await c.req.json().catch(() => undefined)) as
      | Record<string, unknown>
      | undefined;
    if (!payload || typeof payload.rawOutlineText !== 'string') {
      return c.json(
        {error: 'Invalid handoff payload: rawOutlineText string is required'},
        400
      );
    }
    onReceive(payload);
    // Connection: close lets server.close() finish once this response is sent
    c.header('Connection', 'close');
    return c.json({success: true, message: 'Specification received'});
  });
  return app;
}

export interface ListenOptions {
  port: number;
  url: string;
  open: boolean;
  timeoutSeconds: number;
}

/** Serves one handoff on loopback, prints the payload to stdout, then exits. */
export async function listen(options: ListenOptions): Promise<void> {
  const port = await getPort({
    port: portNumbers(options.port, options.port + MAX_PORT_ATTEMPTS - 1),
  });
  const launchUrl = new URL(options.url);
  if (port !== DEFAULT_PORT) {
    launchUrl.searchParams.set('port', String(port));
  }
  if (!['http:', 'https:'].includes(launchUrl.protocol)) {
    throw new Error(`Unsupported URL scheme: ${launchUrl.protocol}`);
  }

  await new Promise<void>((resolve, reject) => {
    const finish = (err?: Error) => {
      clearTimeout(timer);
      server.close();
      server.closeIdleConnections();
      return err ? reject(err) : resolve();
    };
    const app = createApp(options.url, payload => {
      process.stdout.write(`${JSON.stringify(payload)}\n`);
      finish();
    });
    const server = serve({
      fetch: app.fetch,
      hostname: '127.0.0.1',
      port,
    }) as Server;
    const timer = setTimeout(
      () => finish(new Error('Timed out waiting for a specification')),
      options.timeoutSeconds * 1000
    );

    process.stderr.write(
      `draftr listening on http://127.0.0.1:${port}\nOpening: ${launchUrl}\nWaiting for specification from draftr UI...\n`
    );
    if (options.open) {
      open(launchUrl.toString()).catch(err =>
        process.stderr.write(
          `Warning: could not open browser (${err.message}). Open ${launchUrl} manually.\n`
        )
      );
    }
  });
}
