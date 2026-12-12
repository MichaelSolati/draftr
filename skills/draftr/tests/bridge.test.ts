import http from 'node:http';
import net from 'node:net';

import {afterEach, describe, expect, it, vi} from 'vitest';

import {
  buildLaunchUrl,
  createBridgeServer,
  DEFAULT_DRAFTR_URL,
  DEFAULT_PORT,
  findAvailablePort,
  HANDOFF_PATH,
  isAllowedOrigin,
  openBrowser,
  parseCliArgs,
  startBridge,
} from '../scripts/bridge';

const openServers: Array<net.Server | http.Server> = [];

function trackServer<T extends net.Server | http.Server>(server: T): T {
  openServers.push(server);
  return server;
}

afterEach(async () => {
  while (openServers.length > 0) {
    const srv = openServers.pop();
    if (srv?.listening) {
      await new Promise<void>(resolve => srv.close(() => resolve()));
    }
  }
});

async function listenEphemeral(server: http.Server): Promise<number> {
  trackServer(server);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Expected numeric port');
  }
  return address.port;
}

describe('draftr agent handoff bridge', () => {
  describe('isAllowedOrigin', () => {
    it('allows hosted draftr, localhost, loopback, and custom draftrUrl origins', () => {
      expect(
        isAllowedOrigin('https://michaelsolati.github.io', DEFAULT_DRAFTR_URL)
      ).toBe(true);
      expect(isAllowedOrigin('http://localhost:5173', DEFAULT_DRAFTR_URL)).toBe(
        true
      );
      expect(isAllowedOrigin('http://127.0.0.1:4173', DEFAULT_DRAFTR_URL)).toBe(
        true
      );
      expect(
        isAllowedOrigin(
          'https://draftr.internal.dev',
          'https://draftr.internal.dev/app'
        )
      ).toBe(true);
    });

    it('rejects untrusted or malformed origins', () => {
      expect(isAllowedOrigin('https://evil.example', DEFAULT_DRAFTR_URL)).toBe(
        false
      );
      expect(
        isAllowedOrigin('http://localhost.evil.com', DEFAULT_DRAFTR_URL)
      ).toBe(false);
      expect(isAllowedOrigin('not-a-url', DEFAULT_DRAFTR_URL)).toBe(false);
    });
  });

  describe('parseCliArgs and buildLaunchUrl', () => {
    it('returns default options when no flags or env vars are provided', () => {
      const parsed = parseCliArgs([], {});
      expect(parsed).toEqual({
        port: DEFAULT_PORT,
        draftrUrl: DEFAULT_DRAFTR_URL,
        noOpen: false,
      });
    });

    it('parses CLI flags and falls back cleanly on invalid ports', () => {
      expect(
        parseCliArgs(
          ['--port', '4500', '--url', 'http://localhost:5173', '--no-open'],
          {}
        )
      ).toEqual({
        port: 4500,
        draftrUrl: 'http://localhost:5173',
        noOpen: true,
      });

      expect(parseCliArgs(['--port', '80'], {})).toEqual({
        port: DEFAULT_PORT,
        draftrUrl: DEFAULT_DRAFTR_URL,
        noOpen: false,
      });

      expect(
        parseCliArgs([], {
          DRAFTR_URL: 'http://127.0.0.1:5173/',
          DRAFTR_NO_OPEN: '1',
        })
      ).toEqual({
        port: DEFAULT_PORT,
        draftrUrl: 'http://127.0.0.1:5173/',
        noOpen: true,
      });
    });

    it('appends port query parameter only when using a non-default port', () => {
      expect(buildLaunchUrl(DEFAULT_DRAFTR_URL, DEFAULT_PORT)).toBe(
        DEFAULT_DRAFTR_URL
      );
      expect(buildLaunchUrl(DEFAULT_DRAFTR_URL, 4320)).toBe(
        `${DEFAULT_DRAFTR_URL}?port=4320`
      );
      expect(buildLaunchUrl('http://localhost:5173/?foo=bar', 4320)).toBe(
        'http://localhost:5173/?foo=bar&port=4320'
      );
      expect(buildLaunchUrl('http://localhost:5173/#/proj-1', 4320)).toBe(
        'http://localhost:5173/?port=4320#/proj-1'
      );
    });
  });

  describe('openBrowser', () => {
    it('rejects non-http(s) URLs without launching a subprocess', () => {
      const launcher = vi.fn();
      const stderr = {write: vi.fn()};

      openBrowser('javascript:alert(1)', {launcher, stderr});
      openBrowser('file:///etc/passwd', {launcher, stderr});

      expect(launcher).not.toHaveBeenCalled();
      expect(stderr.write).toHaveBeenCalledTimes(2);
    });

    it('dispatches platform-specific launcher arguments and logs errors to stderr', () => {
      const stderr = {write: vi.fn()};
      const launcher = vi.fn(
        (_cmd: string, _args: string[], cb: (err: Error | null) => void) => {
          cb(new Error('spawn failed'));
        }
      );

      openBrowser('https://michaelsolati.github.io/draftr/', {
        platform: 'darwin',
        launcher,
        stderr,
      });
      expect(launcher).toHaveBeenCalledWith(
        'open',
        ['https://michaelsolati.github.io/draftr/'],
        expect.any(Function)
      );

      openBrowser('https://michaelsolati.github.io/draftr/', {
        platform: 'win32',
        launcher,
        stderr,
      });
      expect(launcher).toHaveBeenCalledWith(
        'cmd',
        ['/c', 'start', '', 'https://michaelsolati.github.io/draftr/'],
        expect.any(Function)
      );

      openBrowser('https://michaelsolati.github.io/draftr/', {
        platform: 'linux',
        launcher,
        stderr,
      });
      expect(launcher).toHaveBeenCalledWith(
        'xdg-open',
        ['https://michaelsolati.github.io/draftr/'],
        expect.any(Function)
      );
      expect(stderr.write).toHaveBeenCalledTimes(3);
    });
  });

  describe('findAvailablePort', () => {
    it('skips occupied ports and fails when attempts are exhausted', async () => {
      const blocker = trackServer(net.createServer());
      await new Promise<void>(resolve =>
        blocker.listen(0, '127.0.0.1', resolve)
      );
      const addr = blocker.address();
      if (!addr || typeof addr === 'string') {
        throw new Error('Expected numeric port');
      }

      const nextPort = await findAvailablePort(addr.port, 5);
      expect(nextPort).toBeGreaterThan(addr.port);

      await expect(findAvailablePort(addr.port, 1)).rejects.toThrow(
        /No available port found/
      );
    });
  });

  describe('createBridgeServer', () => {
    it('handles CORS preflight, valid handoff POST, and rejects invalid requests', async () => {
      const onReceive = vi.fn();
      const server = createBridgeServer({
        draftrUrl: DEFAULT_DRAFTR_URL,
        maxBodyBytes: 256,
        onReceive,
      });
      const port = await listenEphemeral(server);
      const base = `http://127.0.0.1:${port}`;

      const preflight = await fetch(`${base}${HANDOFF_PATH}`, {
        method: 'OPTIONS',
        headers: {Origin: 'http://localhost:5173'},
      });
      expect(preflight.status).toBe(204);
      expect(preflight.headers.get('access-control-allow-origin')).toBe(
        'http://localhost:5173'
      );

      const forbidden = await fetch(`${base}${HANDOFF_PATH}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.example',
        },
        body: JSON.stringify({rawOutlineText: 'class A'}),
      });
      expect(forbidden.status).toBe(403);

      const badJson = await fetch(`${base}${HANDOFF_PATH}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: '{invalid-json',
      });
      expect(badJson.status).toBe(400);

      const missingOutline = await fetch(`${base}${HANDOFF_PATH}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({projectName: 'Missing Outline'}),
      });
      expect(missingOutline.status).toBe(400);

      const tooLarge = await fetch(`${base}${HANDOFF_PATH}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({rawOutlineText: 'x'.repeat(400)}),
      });
      expect(tooLarge.status).toBe(413);

      const wrongMethod = await fetch(`${base}${HANDOFF_PATH}`, {
        method: 'GET',
      });
      expect(wrongMethod.status).toBe(405);

      const notFound = await fetch(`${base}/api/unknown`, {
        method: 'POST',
      });
      expect(notFound.status).toBe(404);

      const payload = {
        projectId: 'p1',
        projectName: 'Demo',
        rawOutlineText: 'class AuthService',
      };
      const ok = await fetch(`${base}${HANDOFF_PATH}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:5173',
        },
        body: JSON.stringify(payload),
      });
      expect(ok.status).toBe(200);
      expect(await ok.json()).toEqual({
        success: true,
        message: 'Specification received',
      });
      expect(onReceive).toHaveBeenCalledWith(payload);
    });
  });

  describe('startBridge', () => {
    it('starts on loopback, outputs received payload, and closes cleanly', async () => {
      const stdoutChunks: string[] = [];
      const stderrChunks: string[] = [];
      const basePort = await findAvailablePort(4550, 20);

      const session = await startBridge({
        port: basePort,
        draftrUrl: 'http://localhost:5173/',
        noOpen: true,
        stdout: {write: (chunk: string) => stdoutChunks.push(chunk)},
        stderr: {write: (chunk: string) => stderrChunks.push(chunk)},
      });
      trackServer(session.server);

      expect(session.port).toBeGreaterThanOrEqual(basePort);
      expect(stderrChunks.join('')).toContain(
        `http://127.0.0.1:${session.port}`
      );

      const payload = {
        projectId: 'proj-live',
        projectName: 'Bridge Test',
        rawOutlineText: 'class OrderService\n  public process(): void\n',
      };

      const res = await fetch(
        `http://127.0.0.1:${session.port}${HANDOFF_PATH}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'http://localhost:5173',
          },
          body: JSON.stringify(payload),
        }
      );
      expect(res.status).toBe(200);

      const received = await session.payloadPromise;
      expect(received).toEqual(payload);
      expect(JSON.parse(stdoutChunks.join('').trim())).toEqual(payload);
      expect(session.server.listening).toBe(false);
    });
  });
});
