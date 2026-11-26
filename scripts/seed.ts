// One-time setup of a new Firebase project: creates the starting catalogue and the first admin.
// Never overwrites: if a document already exists it is left alone and reported.
//
//   Real project : GOOGLE_OAUTH_ACCESS_TOKEN=$(gcloud auth print-access-token) \
//                  node scripts/seed.ts <projectId> --admin <owner-firebase-uid>
//   Emulator     : node scripts/seed.ts demo-moin --admin owner --emulator 127.0.0.1:8089
//
// The token is the project owner's own Google Cloud credential, used only to bypass Rules for this
// one-time write. Nothing is stored; no key file is needed.
import { pathToFileURL } from 'node:url';
import { products } from '../src/data/products.ts';
import { defaultCatalogue } from '../src/lib/catalogue/schema.ts';
import { toDocument } from './firestore-wire.ts';

export interface SeedOptions {
  projectId: string;
  adminUid?: string;
  /** Emulator host:port. Omit for the real service (a token is then required). */
  emulator?: string;
  token?: string;
  now?: number;
}
export interface SeedResult { catalogue: 'created' | 'exists'; admin: 'created' | 'exists' | 'skipped' }

async function create(base: string, headers: Record<string, string>, collection: string, id: string, body: unknown): Promise<'created' | 'exists'> {
  const res = await fetch(`${base}/${collection}?documentId=${encodeURIComponent(id)}`, { method: 'POST', headers, body: JSON.stringify(body) });
  if (res.status === 409) return 'exists';
  if (!res.ok) throw new Error(`${collection}/${id}: ${res.status} ${await res.text()}`);
  return 'created';
}

export async function seed(o: SeedOptions): Promise<SeedResult> {
  const host = o.emulator ? `http://${o.emulator}` : 'https://firestore.googleapis.com';
  const base = `${host}/v1/projects/${encodeURIComponent(o.projectId)}/databases/(default)/documents`;
  const token = o.emulator ? 'owner' : o.token;
  if (!token) throw new Error('GOOGLE_OAUTH_ACCESS_TOKEN is required for a real project (gcloud auth print-access-token).');
  const headers = { 'content-type': 'application/json', authorization: `Bearer ${token}` };

  const now = o.now ?? Date.now();
  const doc = toDocument(defaultCatalogue(products, now)) as { fields: Record<string, unknown> };
  doc.fields.updatedAt = { timestampValue: new Date(now).toISOString() };
  const result: SeedResult = { catalogue: await create(base, headers, 'public', 'catalogue', doc), admin: 'skipped' };
  if (o.adminUid) result.admin = await create(base, headers, 'admins', o.adminUid, { fields: { active: { booleanValue: true } } });
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const flag = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
  const projectId = args[0];
  if (!projectId || projectId.startsWith('--')) {
    console.error('Usage: node scripts/seed.ts <projectId> [--admin <uid>] [--emulator host:port]');
    process.exit(2);
  }
  seed({ projectId, adminUid: flag('--admin'), emulator: flag('--emulator'), token: process.env.GOOGLE_OAUTH_ACCESS_TOKEN })
    .then((r) => console.log(JSON.stringify(r)))
    .catch((e) => { console.error(String(e.message ?? e)); process.exit(1); });
}
