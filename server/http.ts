// The Node side: turns a Node request into the API's Request, and serves the built app for
// everything else.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';

/** A year of every Game is well under this. */
const MAX_BODY_BYTES = 4 * 1024 * 1024;

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

export type ApiHandler = (request: Request, address: string) => Promise<Response>;

/** The body, or null if it is too big. What is left of a big one is read and dropped, so the reply gets through. */
function readBytes(req: IncomingMessage): Promise<Buffer | null> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) resolve(null);
      else chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/** Railway's proxy puts the visitor's own address in X-Real-IP. */
function addressOf(req: IncomingMessage): string {
  const real = req.headers['x-real-ip'];
  return (typeof real === 'string' && real) || req.socket.remoteAddress || 'unknown';
}

async function serveApi(req: IncomingMessage, res: ServerResponse, api: ApiHandler): Promise<void> {
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await readBytes(req);
  if (body === null) {
    res.writeHead(413, { 'content-type': 'application/json' }).end('{"error":"That is too much to send."}');
    return;
  }
  const headers = new Headers();
  for (const name of ['content-type', 'cookie'] as const) {
    const value = req.headers[name];
    if (value) headers.set(name, value);
  }
  const request = new Request(new URL(req.url ?? '/', 'http://app.internal'), { method: req.method, headers, body: body && new Uint8Array(body) });
  const response = await api(request, addressOf(req));
  res.writeHead(response.status, Object.fromEntries(response.headers)).end(Buffer.from(await response.arrayBuffer()));
}

function serveFile(req: IncomingMessage, res: ServerResponse, root: string): void {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }
  let path: string;
  try {
    path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://app.internal').pathname));
  } catch {
    res.writeHead(400).end();
    return;
  }
  let file = join(root, path);
  const inside = file === root || file.startsWith(root + sep);
  const isFile = inside && !path.includes('\0') && existsSync(file) && statSync(file).isFile();
  // A missing asset is a 404; any other path is the app, which is one page.
  if (!isFile) {
    if (extname(path) !== '') {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
      return;
    }
    file = join(root, 'index.html');
  }
  // Files in /assets have their content in their name, so they never change. The rest must be
  // checked each time, above all the service worker and the page.
  const hashed = isFile && path.startsWith(`${sep}assets${sep}`);
  res.writeHead(200, {
    'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': statSync(file).size,
    'cache-control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'same-origin',
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
}

export function createAppServer(api: ApiHandler, root: string): Server {
  return createServer((req, res) => {
    const isApi = /^\/api(\/|\?|$)/.test(req.url ?? '');
    if (!isApi) {
      serveFile(req, res, normalize(root));
      return;
    }
    serveApi(req, res, api).catch((error: unknown) => {
      console.error('Request failed', error);
      if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' });
      res.end('{"error":"Something went wrong. Try again."}');
    });
  });
}
