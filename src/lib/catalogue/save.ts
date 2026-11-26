import { Timestamp, doc, getDocFromServer, serverTimestamp, writeBatch, type Firestore, type WriteBatch } from 'firebase/firestore';
import type { Product } from '../order/order';
import { catalogueProblems, offerProblems, type Catalogue } from './schema';

/**
 * Owner save protocol (mirrors firestore.rules): one atomic batch = catalogue update (revision + 1) +
 * immutable audit snapshot keyed by the operation id. Online only; nothing is queued for later.
 */
export type SaveResult =
  | { kind: 'saved'; revision: number }
  | { kind: 'conflict'; current: Catalogue }
  | { kind: 'failed'; reason: 'permission' | 'network' | 'invalid' | 'unknown-outcome' };

/** A catalogue as the editor loaded it: ms timestamps for the UI, raw Firestore values for the save. */
export interface Loaded {
  catalogue: Catalogue;
  raw: Record<string, any>;
}

const CAT = ['public', 'catalogue'] as const;
const SAVE_TIMEOUT_MS = 15_000;

function toMillis(v: unknown): unknown {
  // Real server timestamps carry microseconds: floor to whole milliseconds (the schema wants integers).
  if (v instanceof Timestamp) return Math.floor(v.toMillis());
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toMillis(x)]));
  return v;
}

/** Always the server's copy; throws if unreachable or the stored document is invalid. */
export async function loadCatalogue(db: Firestore, products: readonly Product[]): Promise<Loaded> {
  const snap = await getDocFromServer(doc(db, ...CAT));
  if (!snap.exists()) throw new Error('catalogue document is missing');
  const raw = snap.data();
  const catalogue = toMillis(raw) as Catalogue;
  const problems = catalogueProblems(products, catalogue);
  if (problems.length) throw new Error(`stored catalogue is invalid: ${problems.slice(0, 3).join(', ')}`);
  return { catalogue, raw };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Builds the document to write. Unchanged offers keep their stored values exactly (Firestore keeps
 * microseconds, so a millisecond round trip would look like a change and Rules would reject it). A price
 * or availability timestamp moves only when that value actually changes, as Rules require.
 */
export function buildNext(products: readonly Product[], loaded: Loaded, draft: Catalogue, operationId: string): Record<string, unknown> {
  const base = loaded.catalogue;
  const offers: Record<string, unknown> = {};
  for (const p of products) {
    const was = base.offers[p.id];
    const now = draft.offers[p.id];
    const rawOffer = loaded.raw.offers[p.id];
    if (same(was, now)) {
      offers[p.id] = rawOffer;
      continue;
    }
    const priceChanged = now.pricePaise !== was.pricePaise || now.priceMode !== was.priceMode;
    const availChanged = now.availability !== was.availability || now.stockQty !== was.stockQty;
    offers[p.id] = {
      enabled: now.enabled, priceMode: now.priceMode, pricePaise: now.pricePaise,
      availability: now.availability, stockQty: now.stockQty,
      minQty: now.minQty, stepQty: now.stepQty, maxQty: now.maxQty,
      priceUpdatedAt: priceChanged ? serverTimestamp() : rawOffer.priceUpdatedAt,
      availabilityUpdatedAt: availChanged ? serverTimestamp() : rawOffer.availabilityUpdatedAt,
    };
  }
  return {
    schemaVersion: 1, revision: base.revision + 1, updatedAt: serverTimestamp(), operationId,
    acceptingRequests: draft.acceptingRequests, priceDisplay: draft.priceDisplay, offers,
  };
}

async function auditRevision(db: Firestore, operationId: string): Promise<number | null> {
  const a = await getDocFromServer(doc(db, 'audit', operationId));
  return a.exists() ? (a.data().revision as number) : null;
}

const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'deadline-exceeded' })), ms))]);

export interface SaveOptions {
  /** Test seam: replaces batch.commit(). */
  commit?: (b: WriteBatch) => Promise<void>;
  timeoutMs?: number;
}

/**
 * Never duplicates a save: the operation id is the audit document id, so a repeated or retried save
 * resolves to the existing result. After a timeout or network error the audit record is reread to learn
 * whether the commit actually landed.
 */
export async function saveCatalogue(
  db: Firestore, actorUid: string, products: readonly Product[], loaded: Loaded, draft: Catalogue, operationId: string, opts: SaveOptions = {},
): Promise<SaveResult> {
  for (const p of products) if (offerProblems(p, draft.offers[p.id]).length) return { kind: 'failed', reason: 'invalid' };
  if (typeof draft.acceptingRequests !== 'boolean' || (draft.priceDisplay !== 'show' && draft.priceDisplay !== 'ask')) return { kind: 'failed', reason: 'invalid' };

  try {
    const done = await auditRevision(db, operationId);
    if (done !== null) return { kind: 'saved', revision: done };
    const now = await loadCatalogue(db, products);
    if (now.catalogue.revision !== loaded.catalogue.revision) return { kind: 'conflict', current: now.catalogue };
  } catch (e) {
    return { kind: 'failed', reason: (e as { code?: string }).code === 'permission-denied' ? 'permission' : 'network' };
  }

  const next = buildNext(products, loaded, draft, operationId);
  const audit = { actorUid, requestedAt: serverTimestamp(), previousRevision: loaded.catalogue.revision, revision: next.revision, snapshot: next };
  const batch = writeBatch(db);
  batch.set(doc(db, ...CAT), next);
  batch.set(doc(db, 'audit', operationId), audit);
  try {
    await withTimeout((opts.commit ?? ((b) => b.commit()))(batch), opts.timeoutMs ?? SAVE_TIMEOUT_MS);
    return { kind: 'saved', revision: next.revision as number };
  } catch (e) {
    const code = (e as { code?: string }).code;
    try {
      const landed = await auditRevision(db, operationId);
      if (landed !== null) return { kind: 'saved', revision: landed };
      if (code === 'permission-denied') {
        // Either access ended or another save won the race.
        const cur = await loadCatalogue(db, products);
        return cur.catalogue.revision !== loaded.catalogue.revision ? { kind: 'conflict', current: cur.catalogue } : { kind: 'failed', reason: 'permission' };
      }
      return { kind: 'failed', reason: code === 'invalid-argument' ? 'invalid' : 'network' };
    } catch {
      return { kind: 'failed', reason: 'unknown-outcome' };
    }
  }
}
