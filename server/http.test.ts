// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createAppServer } from './http';

let folder: string;
let server: Server;
let base: string;

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), 'bd-http-'));
  const root = join(folder, 'dist');
  mkdirSync(join(root, 'assets'), { recursive: true });
  writeFileSync(join(root, 'index.html'), '<title>app</title>');
  writeFileSync(join(root, 'sw.js'), '// worker');
  writeFileSync(join(root, 'assets', 'main-abc.js'), '// code');
  writeFileSync(join(folder, 'secret.txt'), 'secret');
  server = createAppServer(async (req, address) => Response.json({ path: new URL(req.url).pathname, address, body: await req.text() }), root);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.close();
  rmSync(folder, { recursive: true, force: true });
});

describe('the app server', () => {
  test('serves the app for the root and for any page address', async () => {
    for (const path of ['/', '/somewhere?date=2026-12-06']) {
      const response = await fetch(base + path);
      expect(await response.text()).toBe('<title>app</title>');
      expect(response.headers.get('cache-control')).toBe('no-cache');
    }
  });

  test('keeps hashed files for good, and checks the service worker every time', async () => {
    expect((await fetch(`${base}/assets/main-abc.js`)).headers.get('cache-control')).toContain('immutable');
    const worker = await fetch(`${base}/sw.js`);
    expect(worker.headers.get('cache-control')).toBe('no-cache');
    expect(worker.headers.get('content-type')).toContain('javascript');
  });

  test('a missing file is a 404, not the app', async () => {
    expect((await fetch(`${base}/assets/gone.js`)).status).toBe(404);
  });

  test.each(['/../secret.txt', '/%2e%2e/secret.txt', '/..%5csecret.txt', '/assets/..%2f..%2fsecret.txt'])('%s cannot leave the folder', async (path) => {
    // fetch tidies the path first, so this goes out raw.
    const { port } = server.address() as AddressInfo;
    const body = await new Promise<string>((resolve, reject) => {
      request({ port, path }, (res) => {
        let text = '';
        res.on('data', (chunk) => (text += chunk)).on('end', () => resolve(text));
      })
        .on('error', reject)
        .end();
    });
    expect(body).not.toContain('secret');
  });

  test('passes /api through with the visitor address, and refuses a huge body', async () => {
    const reply = await fetch(`${base}/api/sync?x=1`, { method: 'POST', body: 'hello', headers: { 'x-real-ip': '9.9.9.9' } });
    expect(await reply.json()).toEqual({ path: '/api/sync', address: '9.9.9.9', body: 'hello' });
    expect((await fetch(`${base}/api/sync`, { method: 'POST', body: 'x'.repeat(5 * 1024 * 1024) })).status).toBe(413);
  });
});
