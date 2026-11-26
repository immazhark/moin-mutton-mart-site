import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { Timestamp, doc, getDoc, setDoc, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { products } from '../../src/data/products';
import { seed as seedProject } from '../../scripts/seed';
import { readCatalogue } from '../../src/lib/catalogue/rest';
import { defaultOffer, type Catalogue } from '../../src/lib/catalogue/schema';
import { loadCatalogue, saveCatalogue, type Loaded } from '../../src/lib/catalogue/save';

let env: RulesTestEnvironment;
let n = 0;
const op = () => `save-test-${++n}-${Date.now()}`;

// One stored timestamp carries sub-millisecond digits, as real server timestamps do. Rewriting an
// untouched offer through a millisecond round trip would change it and Rules would reject the save.
const seed = () => ({
  schemaVersion: 1, revision: 1, updatedAt: Timestamp.fromMillis(1_000), operationId: 'seed-00001',
  acceptingRequests: true, priceDisplay: 'ask',
  offers: Object.fromEntries(products.map((p) => [p.id, p.id === 'head'
    ? { ...defaultOffer(p), pricePaise: 90000, priceMode: 'show', priceUpdatedAt: new Timestamp(1_700_000_000, 123_456_000) }
    : defaultOffer(p)])),
});

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-moin-rules', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8089 } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'public/catalogue'), seed());
    await setDoc(doc(db, 'admins/owner'), { active: true });
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
const edited = (l: Loaded, f: (c: Catalogue) => void): Catalogue => { const d = structuredClone(l.catalogue); f(d); return d; };
const rawRevision = async () => {
  let r = 0;
  await env.withSecurityRulesDisabled(async (c) => { r = (await getDoc(doc(c.firestore(), 'public/catalogue'))).data()!.revision; });
  return r;
};

describe('saveCatalogue', () => {
  it('saves a price and availability change and bumps the revision once', async () => {
    const db = as('owner');
    const loaded = await loadCatalogue(db, products);
    const draft = edited(loaded, (c) => {
      Object.assign(c.offers['mutton-bone'], { pricePaise: 85000, priceMode: 'show' });
      c.offers.paya.availability = 'sold_out';
    });
    expect(await saveCatalogue(db, 'owner', products, loaded, draft, op())).toEqual({ kind: 'saved', revision: 2 });
    const after = await loadCatalogue(db, products);
    expect(after.catalogue.offers['mutton-bone'].pricePaise).toBe(85000);
    expect(after.catalogue.offers['mutton-bone'].priceUpdatedAt).not.toBeNull();
    expect(after.catalogue.offers.paya.availabilityUpdatedAt).not.toBeNull();
    // Untouched offers, including the sub-millisecond one, are byte-identical.
    expect(after.raw.offers.head.priceUpdatedAt.nanoseconds).toBe(123_456_000);
  });

  it('can save the shop-wide switches alone', async () => {
    const db = as('owner');
    const loaded = await loadCatalogue(db, products);
    const r = await saveCatalogue(db, 'owner', products, loaded, edited(loaded, (c) => { c.acceptingRequests = false; c.priceDisplay = 'show'; }), op());
    expect(r.kind).toBe('saved');
  });

  it('returns the existing result for a repeated operation id and never double-saves', async () => {
    const db = as('owner');
    const loaded = await loadCatalogue(db, products);
    const draft = edited(loaded, (c) => { c.offers.paya.enabled = false; });
    const id = op();
    expect(await saveCatalogue(db, 'owner', products, loaded, draft, id)).toEqual({ kind: 'saved', revision: 2 });
    expect(await saveCatalogue(db, 'owner', products, loaded, draft, id)).toEqual({ kind: 'saved', revision: 2 });
    expect(await rawRevision()).toBe(2);
  });

  it('reports a conflict with the current catalogue instead of overwriting', async () => {
    const mine = as('owner');
    const stale = await loadCatalogue(mine, products);
    const other = await loadCatalogue(mine, products);
    await saveCatalogue(mine, 'owner', products, other, edited(other, (c) => { c.offers.head.enabled = false; }), op());
    const r = await saveCatalogue(mine, 'owner', products, stale, edited(stale, (c) => { c.offers.paya.enabled = false; }), op());
    expect(r.kind).toBe('conflict');
    if (r.kind === 'conflict') {
      expect(r.current.revision).toBe(2);
      expect(r.current.offers.head.enabled).toBe(false);
    }
    expect(await rawRevision()).toBe(2);
  });

  it('after a timeout where the commit actually landed, rereads the audit record and reports saved', async () => {
    const db = as('owner');
    const loaded = await loadCatalogue(db, products);
    const r = await saveCatalogue(db, 'owner', products, loaded, edited(loaded, (c) => { c.offers.paya.enabled = false; }), op(), {
      commit: async (b) => { await b.commit(); throw Object.assign(new Error('deadline'), { code: 'deadline-exceeded' }); },
    });
    expect(r).toEqual({ kind: 'saved', revision: 2 });
    expect(await rawRevision()).toBe(2);
  });

  it('after a failure where nothing landed, reports a network failure and a retry with the same id then saves', async () => {
    const db = as('owner');
    const loaded = await loadCatalogue(db, products);
    const draft = edited(loaded, (c) => { c.offers.paya.enabled = false; });
    const id = op();
    const failed = await saveCatalogue(db, 'owner', products, loaded, draft, id, {
      commit: async () => { throw Object.assign(new Error('offline'), { code: 'unavailable' }); },
    });
    expect(failed).toEqual({ kind: 'failed', reason: 'network' });
    expect(await rawRevision()).toBe(1);
    expect(await saveCatalogue(db, 'owner', products, loaded, draft, id)).toEqual({ kind: 'saved', revision: 2 });
  });

  it('times out a commit that never answers without claiming success', async () => {
    const db = as('owner');
    const loaded = await loadCatalogue(db, products);
    const r = await saveCatalogue(db, 'owner', products, loaded, edited(loaded, (c) => { c.offers.paya.enabled = false; }), op(), {
      commit: () => new Promise<void>(() => {}), timeoutMs: 50,
    });
    expect(r).toEqual({ kind: 'failed', reason: 'network' });
  });

  it('refuses invalid drafts before any write', async () => {
    const db = as('owner');
    const loaded = await loadCatalogue(db, products);
    const r = await saveCatalogue(db, 'owner', products, loaded, edited(loaded, (c) => { c.offers.paya.pricePaise = 0; }), op());
    expect(r).toEqual({ kind: 'failed', reason: 'invalid' });
    expect(await rawRevision()).toBe(1);
  });

  it('reports a permission failure for a signed-in non-admin and for a revoked admin', async () => {
    const loaded = await loadCatalogue(as('owner'), products);
    const draft = edited(loaded, (c) => { c.offers.paya.enabled = false; });
    expect(await saveCatalogue(as('stranger'), 'stranger', products, loaded, draft, op())).toEqual({ kind: 'failed', reason: 'permission' });
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), 'admins/owner'), { active: false }));
    expect(await saveCatalogue(as('owner'), 'owner', products, loaded, draft, op())).toEqual({ kind: 'failed', reason: 'permission' });
    expect(await rawRevision()).toBe(1);
  });
});

describe('seed script', () => {
  it('creates a catalogue the app accepts and an admin who can then save, and never overwrites', async () => {
    await env.clearFirestore();
    const opts = { projectId: 'demo-moin-rules', adminUid: 'first-owner', emulator: '127.0.0.1:8089' };
    expect(await seedProject(opts)).toEqual({ catalogue: 'created', admin: 'created' });
    expect(await seedProject(opts)).toEqual({ catalogue: 'exists', admin: 'exists' });
    await expect(seedProject({ projectId: 'demo-moin-rules' })).rejects.toThrow(/ACCESS_TOKEN/);

    const pub = await readCatalogue(products, { projectId: 'demo-moin-rules', base: 'http://127.0.0.1:8089' });
    expect(pub.revision).toBe(1);
    expect(pub.priceDisplay).toBe('ask');
    expect(Object.values(pub.offers).every((o) => o.pricePaise === null && o.availability === 'ask')).toBe(true);

    const db = as('first-owner');
    const loaded = await loadCatalogue(db, products);
    const draft = structuredClone(loaded.catalogue);
    Object.assign(draft.offers['mutton-bone'], { pricePaise: 85000, priceMode: 'show' });
    expect(await saveCatalogue(db, 'first-owner', products, loaded, draft, op())).toEqual({ kind: 'saved', revision: 2 });
  });
});

describe('customer REST read', () => {
  it('reads the public document from the emulator with the same strict schema', async () => {
    const c = await readCatalogue(products, { projectId: 'demo-moin-rules', base: 'http://127.0.0.1:8089' });
    expect(c.revision).toBe(1);
    expect(c.offers.head.pricePaise).toBe(90000);
    expect(c.offers.head.priceUpdatedAt).toBe(1_700_000_000_123);
  });
});
