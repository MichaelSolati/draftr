import {describe, expect, it, vi} from 'vitest';

import {createApp, DEFAULT_URL, listen} from './listen';

const URL = '/api/agent/handoff';

function post(
  app: ReturnType<typeof createApp>,
  body: string,
  origin?: string
) {
  return app.request(URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(origin && {Origin: origin}),
    },
    body,
  });
}

describe('createApp', () => {
  it('accepts a valid payload from the hosted UI and calls onReceive', async () => {
    const onReceive = vi.fn();
    const res = await post(
      createApp(DEFAULT_URL, onReceive),
      '{"rawOutlineText":"db A"}',
      'https://michaelsolati.github.io'
    );
    expect(res.status).toBe(200);
    expect(onReceive).toHaveBeenCalledWith({rawOutlineText: 'db A'});
  });

  it('accepts localhost origins', async () => {
    const res = await post(
      createApp(DEFAULT_URL, vi.fn()),
      '{"rawOutlineText":""}',
      'http://localhost:5173'
    );
    expect(res.status).toBe(200);
  });

  it('rejects other origins without calling onReceive', async () => {
    const onReceive = vi.fn();
    const res = await post(
      createApp(DEFAULT_URL, onReceive),
      '{"rawOutlineText":"db A"}',
      'https://evil.example'
    );
    expect(res.status).toBe(403);
    expect(onReceive).not.toHaveBeenCalled();
  });

  it('rejects malformed and incomplete bodies', async () => {
    const app = createApp(DEFAULT_URL, vi.fn());
    expect((await post(app, 'not json')).status).toBe(400);
    expect((await post(app, '{"x":1}')).status).toBe(400);
  });

  it('rejects oversized bodies', async () => {
    const big = JSON.stringify({rawOutlineText: 'a'.repeat(3 * 1024 * 1024)});
    expect((await post(createApp(DEFAULT_URL, vi.fn()), big)).status).toBe(413);
  });

  it('returns 404 for other paths', async () => {
    const res = await createApp(DEFAULT_URL, vi.fn()).request('/other');
    expect(res.status).toBe(404);
  });
});

describe('listen', () => {
  const options = {port: 45318, url: DEFAULT_URL, open: false};

  it('prints the first valid payload to stdout and resolves', async () => {
    let out = '';
    vi.spyOn(process.stdout, 'write').mockImplementation(chunk => {
      out += chunk;
      return true;
    });
    vi.spyOn(process.stderr, 'write').mockReturnValue(true);

    const done = listen({...options, timeoutSeconds: 5});
    await vi.waitFor(async () => {
      const res = await fetch('http://127.0.0.1:45318/api/agent/handoff', {
        method: 'POST',
        body: '{"rawOutlineText":"db A"}',
      });
      expect(res.status).toBe(200);
    });
    await done;
    expect(JSON.parse(out)).toEqual({rawOutlineText: 'db A'});
    vi.restoreAllMocks();
  });

  it('rejects when no spec arrives before the timeout', async () => {
    vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    await expect(
      listen({...options, port: 45400, timeoutSeconds: 0.05})
    ).rejects.toThrow('Timed out');
    vi.restoreAllMocks();
  });

  it('refuses non-http URLs', async () => {
    await expect(
      listen({...options, url: 'file:///etc/passwd', timeoutSeconds: 1})
    ).rejects.toThrow('Unsupported URL scheme');
  });
});
