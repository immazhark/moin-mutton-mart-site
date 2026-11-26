// Dependency-free static server for the built site (used by Playwright). Usage: node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { products } from '../src/data/products.ts';
import { defaultCatalogue } from '../src/lib/catalogue/schema.ts';
import { toDocument } from './firestore-wire.ts';

const root = join(process.cwd(), process.env.DIST ?? 'dist');
const FIXTURE = '/__firestore/v1/projects/demo-e2e/databases/(default)/documents/public/catalogue';
const fixtureBody = JSON.stringify(toDocument(defaultCatalogue(products, 1_000)));
// Apply the same global headers Firebase Hosting will send, so tests run under the real policy.
const globalHeaders = Object.fromEntries(JSON.parse(readFileSync('firebase.json', 'utf8')).hosting.headers[0].headers.map((h) => [h.key, h.value]));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.json': 'application/json' };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // Stand-in for the Firestore REST endpoint: the default catalogue (all offered, nothing priced).
  if (path === FIXTURE) return res.writeHead(200, { 'content-type': 'application/json' }).end(fixtureBody);
  let p = normalize(path).replace(/^[/\\]+/, '');
  if (p.includes('..')) return res.writeHead(400).end();
  if (!extname(p)) p = join(p, 'index.html');
  try {
    res.writeHead(200, { ...globalHeaders, 'content-type': types[extname(p)] ?? 'application/octet-stream' }).end(await readFile(join(root, p)));
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(Number(process.argv[2] ?? 4321), '127.0.0.1');
