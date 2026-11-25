import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { Timestamp, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { products } from '../../src/data/products';
import { defaultOffer } from '../../src/lib/catalogue/schema';

let env: RulesTestEnvironment;
let n = 0;

const CAT = 'public/catalogue';
const seed = () => ({
  schemaVersion: 1, revision: 1, updatedAt: Timestamp.fromMillis(1_000), operationId: 'seed-00001',
  acceptingRequests: true, priceDisplay: 'ask',
  offers: Object.fromEntries(products.map((p) => [p.id, defaultOffer(p)])),
});
type Data = ReturnType<typeof seed>;

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-moin-rules', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8089 } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, CAT), seed());
    await setDoc(doc(db, 'admins/owner'), { active: true });
    await setDoc(doc(db, 'admins/revoked'), { active: false });
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
/** Reads with rules disabled; the callback's return value is not passed through, so capture it. */
async function peek<T>(fn: (db: Firestore) => Promise<T>): Promise<T> {
  let out!: T;
  await env.withSecurityRulesDisabled(async (c) => {
    out = await fn(c.firestore() as unknown as Firestore);
  });
  return out;
}
const current = (): Promise<Data> => peek(async (db) => (await getDoc(doc(db, CAT))).data() as Data);
const auditIds = (): Promise<string[]> => peek(async (db) => (await getDocs(collection(db, 'audit'))).docs.map((d) => d.id));

/** The client protocol: one atomic batch = catalogue update (revision+1) + matching audit snapshot. */
async function save(db: Firestore, edit: (d: Data) => void, over: { audit?: (a: Record<string, unknown>) => void; skipAudit?: boolean; revisionJump?: number } = {}) {
  const old = await current();
  const next = structuredClone(old) as Data;
  // structuredClone turns Timestamps into plain objects: restore the unchanged ones.
  for (const id of Object.keys(old.offers)) next.offers[id] = { ...old.offers[id] };
  edit(next);
  const opId = `op-${++n}-${Date.now()}`;
  Object.assign(next, { revision: old.revision + (over.revisionJump ?? 1), updatedAt: serverTimestamp(), operationId: opId });
  const audit: Record<string, unknown> = { actorUid: 'owner', requestedAt: serverTimestamp(), previousRevision: old.revision, revision: next.revision, snapshot: next };
  over.audit?.(audit);
  const b = writeBatch(db);
  b.set(doc(db, CAT), next);
  if (!over.skipAudit) b.set(doc(db, 'audit', opId), audit);
  return b.commit();
}
const price = (id: string, paise: number | null) => (d: Data) => {
  const o = d.offers[id] as unknown as Record<string, unknown>;
  o.pricePaise = paise; o.priceMode = 'show'; o.priceUpdatedAt = serverTimestamp();
};
const patch = (id: string, fields: Record<string, unknown>) => (d: Data) => { Object.assign(d.offers[id], fields); };

describe('reads', () => {
  it('lets anyone get the catalogue but never list it', async () => {
    const anon = env.unauthenticatedContext().firestore() as unknown as Firestore;
    await assertSucceeds(getDoc(doc(anon, CAT)));
    await assertFails(getDocs(collection(anon, 'public')));
  });
  it('keeps audit and membership private', async () => {
    await assertSucceeds(save(as('owner'), price('mutton-bone', 85000)));
    const audit = (await auditIds())[0];
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'audit', audit)));
    await assertFails(getDoc(doc(as('stranger'), 'audit', audit)));
    await assertSucceeds(getDoc(doc(as('owner'), 'audit', audit)));
    await assertSucceeds(getDoc(doc(as('owner'), 'admins/owner')));
    await assertFails(getDoc(doc(as('stranger'), 'admins/owner')));
  });
});

describe('who may write', () => {
  it('rejects anonymous, non-members, revoked and inactive admins', async () => {
    await assertFails(save(env.unauthenticatedContext().firestore() as unknown as Firestore, price('mutton-bone', 85000)));
    await assertFails(save(as('stranger'), price('mutton-bone', 85000)));
    await assertFails(save(as('revoked'), price('mutton-bone', 85000), { audit: (a) => (a.actorUid = 'revoked') }));
  });
  it('stops a signed-in admin the moment membership is revoked', async () => {
    const db = as('owner');
    await assertSucceeds(save(db, price('mutton-bone', 85000)));
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), 'admins/owner'), { active: false }));
    await assertFails(save(db, price('mutton-bone', 86000)));
    await env.withSecurityRulesDisabled(async (c) => deleteDoc(doc(c.firestore(), 'admins/owner')));
    await assertFails(save(db, price('mutton-bone', 87000)));
  });
  it('never lets clients write membership or create/delete the catalogue', async () => {
    const db = as('owner');
    await assertFails(setDoc(doc(db, 'admins/stranger'), { active: true }));
    await assertFails(deleteDoc(doc(db, CAT)));
    await assertFails(setDoc(doc(db, 'public/other'), { x: 1 }));
  });
});

describe('audited atomic publication', () => {
  it('publishes price, availability, quantity options and stock in one save', async () => {
    await assertSucceeds(save(as('owner'), (d) => {
      price('mutton-bone', 85000)(d);
      patch('paya', { availability: 'sold_out', availabilityUpdatedAt: serverTimestamp() })(d);
      patch('liver', { minQty: 500, maxQty: 1000, stockQty: 1500, availabilityUpdatedAt: serverTimestamp() })(d);
    }));
    const d = await current();
    expect(d.revision).toBe(2);
  });
  it('allows the shop-wide ask-rate switch and keeps saved rates', async () => {
    await assertSucceeds(save(as('owner'), price('mutton-bone', 85000)));
    await assertSucceeds(save(as('owner'), (d) => { d.priceDisplay = 'show'; }));
    await assertSucceeds(save(as('owner'), (d) => { d.priceDisplay = 'ask'; }));
    expect((await current()).offers['mutton-bone'].pricePaise).toBe(85000);
  });
  it('can reprice all 13 offers and change availability on 7 in one save (Rules expression limit)', async () => {
    await assertSucceeds(save(as('owner'), (d) => {
      products.forEach((p, i) => {
        price(p.id, 50000)(d);
        if (i % 2 === 0) patch(p.id, { availability: 'sold_out', availabilityUpdatedAt: serverTimestamp() })(d);
      });
    }));
  });
  it('requires the matching audit record', async () => {
    await assertFails(save(as('owner'), price('mutton-bone', 85000), { skipAudit: true }));
    await assertFails(save(as('owner'), price('mutton-bone', 85000), { audit: (a) => (a.actorUid = 'someone-else') }));
    await assertFails(save(as('owner'), price('mutton-bone', 85000), { audit: (a) => (a.snapshot = { ...(a.snapshot as object), acceptingRequests: false }) }));
    await assertFails(save(as('owner'), price('mutton-bone', 85000), { audit: (a) => (a.previousRevision = 0) }));
    await assertFails(save(as('owner'), price('mutton-bone', 85000), { audit: (a) => (a.extra = 'x') }));
  });
  it('rejects an audit record on its own and any audit edit or delete', async () => {
    const db = as('owner');
    await assertFails(setDoc(doc(db, 'audit/lonely-op-1'), { actorUid: 'owner', requestedAt: serverTimestamp(), previousRevision: 1, revision: 2, snapshot: seed() }));
    await assertSucceeds(save(db, price('mutton-bone', 85000)));
    const id = (await auditIds())[0];
    await assertFails(updateDoc(doc(db, 'audit', id), { actorUid: 'x' }));
    await assertFails(deleteDoc(doc(db, 'audit', id)));
  });
  it('rejects stale, repeated and skipped revisions', async () => {
    await assertFails(save(as('owner'), price('mutton-bone', 85000), { revisionJump: 0 }));
    await assertFails(save(as('owner'), price('mutton-bone', 85000), { revisionJump: 2 }));
  });
});

describe('field validation', () => {
  const bad: [string, (d: Data) => void][] = [
    ['zero price', price('mutton-bone', 0)],
    ['negative price', price('mutton-bone', -5)],
    ['fractional price', price('mutton-bone', 10.5)],
    ['absurd price', price('mutton-bone', 10_000_001)],
    ['string price', patch('mutton-bone', { pricePaise: '900', priceUpdatedAt: serverTimestamp() })],
    ['unknown availability', patch('paya', { availability: 'maybe', availabilityUpdatedAt: serverTimestamp() })],
    ['unknown price mode', patch('paya', { priceMode: 'free', priceUpdatedAt: serverTimestamp() })],
    ['extra offer field', patch('paya', { unit: 'kg' })],
    ['negative stock', patch('liver', { stockQty: -1, availabilityUpdatedAt: serverTimestamp() })],
    ['stock above limit', patch('liver', { stockQty: 1_000_001, availabilityUpdatedAt: serverTimestamp() })],
    ['step not a multiple of the product step', patch('mutton-bone', { stepQty: 250 })],
    ['max above product maximum', patch('mutton-bone', { maxQty: 10500 })],
    ['min below product step', patch('liver', { minQty: 125 })],
    ['min above max', patch('liver', { minQty: 2000, maxQty: 500 })],
    ['max off the step grid', patch('mutton-bone', { maxQty: 1250 })],
    ['price time changed with no price change', patch('mutton-bone', { priceUpdatedAt: serverTimestamp() })],
    ['availability time changed with no change', patch('mutton-bone', { availabilityUpdatedAt: serverTimestamp() })],
    ['price changed but time not updated', patch('mutton-bone', { pricePaise: 90000, priceMode: 'show' })],
    ['unknown top-level field', (d) => Object.assign(d, { role: 'admin' })],
    ['unknown product', (d) => Object.assign(d.offers, { 'goat-tongue': defaultOffer(products[0]) })],
    ['missing product', (d) => { delete d.offers.paya; }],
    ['wrong schema version', (d) => Object.assign(d, { schemaVersion: 2 })],
  ];
  for (const [name, edit] of bad) it(`rejects ${name}`, async () => assertFails(save(as('owner'), edit)));
  it('accepts null price and null stock (unknown / untracked)', async () => {
    await assertSucceeds(save(as('owner'), price('mutton-bone', 85000)));
    await assertSucceeds(save(as('owner'), price('mutton-bone', null)));
    expect((await current()).offers['mutton-bone'].pricePaise).toBeNull();
  });
  it('accepts zero tracked stock', async () =>
    assertSucceeds(save(as('owner'), patch('liver', { stockQty: 0, availabilityUpdatedAt: serverTimestamp() }))));
});
