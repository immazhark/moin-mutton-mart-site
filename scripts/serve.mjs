// Dependency-free static server for the built site (used by Playwright). Usage: node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const root = join(process.cwd(), 'dist');
// Apply the same global headers Firebase Hosting will send, so tests run under the real policy.
const globalHeaders = Object.fromEntries(JSON.parse(readFileSync('firebase.json', 'utf8')).hosting.headers[0].headers.map((h) => [h.key, h.value]));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.json': 'application/json' };

createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '');
  if (p.includes('..')) return res.writeHead(400).end();
  if (!extname(p)) p = join(p, 'index.html');
  try {
    res.writeHead(200, { ...globalHeaders, 'content-type': types[extname(p)] ?? 'application/octet-stream' }).end(await readFile(join(root, p)));
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(Number(process.argv[2] ?? 4321), '127.0.0.1');
