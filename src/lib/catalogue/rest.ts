import type { Product } from '../order/order';
import { catalogueProblems, type Catalogue } from './schema';

/** Customer read: one plain REST GET of the single public document. No SDK, no listener, always the server's copy. */
const DEFAULT_BASE = 'https://firestore.googleapis.com';
export const READ_TIMEOUT_MS = 8000;

type Wire = Record<string, unknown>;

/** Decodes only the Firestore value kinds the catalogue uses; anything else (e.g. a double) is an error. */
export function decodeValue(v: Wire): unknown {
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) return Date.parse(v.timestampValue as string);
  if ('mapValue' in v) {
    const fields = ((v.mapValue as Wire).fields ?? {}) as Record<string, Wire>;
    return Object.fromEntries(Object.entries(fields).map(([k, x]) => [k, decodeValue(x)]));
  }
  throw new Error('unsupported value');
}

export interface ReadOptions {
  projectId: string;
  /** Override for the emulator or tests. */
  base?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** Throws on network failure, timeout, non-200 or a document that fails the strict schema. Never returns stale data. */
export async function readCatalogue(products: readonly Product[], o: ReadOptions): Promise<Catalogue> {
  const url = `${o.base ?? DEFAULT_BASE}/v1/projects/${encodeURIComponent(o.projectId)}/databases/(default)/documents/public/catalogue`;
  const res = await (o.fetchImpl ?? fetch)(url, { cache: 'no-store', signal: AbortSignal.timeout(o.timeoutMs ?? READ_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`catalogue read failed: ${res.status}`);
  const doc = (await res.json()) as { fields?: Record<string, Wire> };
  const data = decodeValue({ mapValue: { fields: doc.fields } });
  const problems = catalogueProblems(products, data);
  if (problems.length) throw new Error(`invalid catalogue: ${problems.slice(0, 3).join(', ')}`);
  return data as Catalogue;
}
