import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDocFromServer, Timestamp, disableNetwork, enableNetwork } from 'firebase/firestore';
import { products } from '../../src/data/products.ts';
import { getCatalogueFromServer, getActiveMembership, saveCatalogue } from '../../src/lib/catalogue/firestore.ts';
import { editableDraft } from '../../src/lib/catalogue/publication.ts';
import { saveCampaigns } from '../../src/lib/catalogue/campaigns-firestore.ts';
import { readPublicCampaigns } from '../../src/lib/catalogue/public-read.ts';

if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8088') throw Error('Refusing non-local Firestore');
// The disposable integration model exercises all other authorized writes while
// the real customer/owner metadata retains its unresolved kidney publication lock.
const approved = products;
// The stored document predates the six newer products, so the first save exercises the upgrade path.
const newer = new Set(['shoulder', 'chops', 'neck', 'loin', 'mince', 'boneless-chicken']);
const stamp = new Timestamp(1, 123456000);
const fixture = () => ({
  schemaVersion: 1, revision: 1, updatedAt: stamp, operationId: 'bootstrap', acceptingRequests: true, showPrices: true,
  offers: Object.fromEntries(approved.filter(p => !newer.has(p.id)).map(p => [p.id, { enabled: true, pricePaise: p.allowUnconfirmedAsk || p.id === 'kidney' ? null : 100000, priceVisibility: p.allowUnconfirmedAsk || p.id === 'kidney' ? 'ask' : 'inherit', availability: 'available', stockQuantity: null, priceUpdatedAt: stamp, availabilityUpdatedAt: stamp }])),
});
let env;
const owner = () => env.authenticatedContext('owner').firestore();
const publicDb = () => env.unauthenticatedContext().firestore();
const currentRef = db => doc(db, 'public', 'catalogue');
const readCampaigns = () => readPublicCampaigns('demo-moin-security', 'fixture', products,
  (url, init) => fetch(String(url).replace('https://firestore.googleapis.com', 'http://127.0.0.1:8088'), init));
const auditRef = (db, id) => doc(db, 'audit', id);
async function intent(db, id) {
  const current = await getCatalogueFromServer(db, approved);
  return { expectedRevision: current.revision, operationId: id, draft: editableDraft(current) };
}

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-moin-security', firestore: {
    host: '127.0.0.1', port: 8088,
    rules: readFileSync(new URL('../../firebase/firestore.rules', import.meta.url), 'utf8'),
  } });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await Promise.all([setDoc(currentRef(db), fixture()), setDoc(doc(db, 'admins', 'owner'), { active: true }), setDoc(doc(db, 'admins', 'second'), { active: true })]);
  });
});
afterAll(async () => { await env?.cleanup(); });

describe('real Firestore Web SDK transaction', () => {
  it('reads public catalogue from server and verifies membership privately', async () => {
    expect((await getCatalogueFromServer(publicDb(), approved)).revision).toBe(1);
    expect(await getActiveMembership(owner(), 'owner')).toBe(true);
    const other = env.authenticatedContext('other').firestore();
    expect(await getActiveMembership(other, 'other')).toBe(false);
    await expect(getActiveMembership(other, 'owner')).rejects.toThrow();
  });
  it('atomically saves all 18 offers with a matching audit and extra audit document and genuine server timestamps', async () => {
    const db = owner();
    const change = await intent(db, 'all-13');
    for (const offer of Object.values(change.draft.offers)) { if (offer.pricePaise !== null) offer.pricePaise += 1000; offer.stockQuantity = 100; }
    expect(await saveCatalogue(db, 'owner', change, approved)).toEqual({ kind: 'saved', revision: 2 });
    const raw = (await getDocFromServer(currentRef(db))).data();
    const audit = (await getDocFromServer(auditRef(db, 'all-13'))).data();
    expect(Object.keys(raw.offers)).toHaveLength(18);
    expect(audit.snapshot).toEqual(raw);
    expect((await getDocFromServer(doc(db, 'auditExtra', 'all-13'))).exists()).toBe(true);
    expect(audit.createdAt.isEqual(raw.updatedAt)).toBe(true);
    for (const [id, offer] of Object.entries(raw.offers)) {
      expect(offer.priceUpdatedAt.isEqual(offer.pricePaise === null && !newer.has(id) ? stamp : raw.updatedAt)).toBe(true);
      expect(offer.availabilityUpdatedAt.isEqual(raw.updatedAt)).toBe(true);
    }
  });
  it('retains untouched nanosecond timestamps and recovers an already committed operation', async () => {
    const db = owner();
    const first = await intent(db, 'first');
    first.draft.offers.paya.pricePaise += 1000;
    await saveCatalogue(db, 'owner', first, approved);
    const raw = (await getDocFromServer(currentRef(db))).data();
    expect(raw.offers.paya.availabilityUpdatedAt.isEqual(stamp)).toBe(true);
    expect(raw.offers.boneless.priceUpdatedAt.isEqual(stamp)).toBe(true);
    const second = await intent(db, 'second');
    second.draft.showPrices = false;
    await saveCatalogue(db, 'owner', second, approved);
    expect(await saveCatalogue(db, 'owner', first, approved)).toEqual({ kind: 'already_committed', revision: 2 });
    expect((await getCatalogueFromServer(db, approved)).revision).toBe(3);
    first.draft.offers.paya.pricePaise += 1000;
    await expect(saveCatalogue(db, 'owner', first, approved)).rejects.toThrow();
  });
  it('does not overwrite a competing editor with a stale revision', async () => {
    const firstDb = owner(), secondDb = env.authenticatedContext('second').firestore();
    const first = await intent(firstDb, 'first'), second = await intent(secondDb, 'second');
    first.draft.showPrices = false; second.draft.acceptingRequests = false;
    expect(await saveCatalogue(firstDb, 'owner', first, approved)).toEqual({ kind: 'saved', revision: 2 });
    expect(await saveCatalogue(secondDb, 'second', second, approved)).toEqual({ kind: 'conflict', revision: 2 });
    const current = await getCatalogueFromServer(firstDb, approved);
    expect(current.acceptingRequests).toBe(true);
    expect((await getDocFromServer(auditRef(firstDb, 'second'))).exists()).toBe(false);
  });
  it('blocks revoked and non-member administrators, including previously authenticated users', async () => {
    const db = owner();
    const request = await intent(db, 'revoked');
    request.draft.showPrices = false;
    await env.withSecurityRulesDisabled(async context => setDoc(doc(context.firestore(), 'admins', 'owner'), { active: false }));
    expect(await getActiveMembership(db, 'owner')).toBe(false);
    await expect(saveCatalogue(db, 'owner', request, approved)).rejects.toThrow();
    const other = env.authenticatedContext('other').firestore();
    await expect(saveCatalogue(other, 'other', request, approved)).rejects.toThrow();
    expect((await getCatalogueFromServer(publicDb(), approved)).revision).toBe(1);
  });
  it('does not trust cached public data when the server is unavailable', async () => {
    const db = publicDb();
    await getCatalogueFromServer(db, approved);
    await disableNetwork(db);
    try { await expect(getCatalogueFromServer(db, approved)).rejects.toThrow(); }
    finally { await enableNetwork(db); }
  });
  it('does not write unchanged drafts or drafts with unconfirmed charging metadata', async () => {
    const db = owner(); const request = await intent(db, 'noop');
    expect(await saveCatalogue(db, 'owner', request, approved)).toEqual({ kind: 'unchanged', revision: 1 });
    request.draft.showPrices = false;
    const locked = products.map(p => p.id === 'kidney' ? { ...p, pricingBasis: null } : p);
    await expect(saveCatalogue(db, 'owner', request, locked)).rejects.toThrow('Catalogue not ready');
    expect((await getCatalogueFromServer(db, approved)).revision).toBe(1);
  });
});

describe('campaigns through the real Firestore Web SDK', () => {
  const special = (over = {}) => ({ productId: 'mutton-bone', headline: 'Fresh mutton with bone today', enabled: true, ...over });
  const campaignsRef = db => doc(db, 'public', 'campaigns');
  const campaignAuditRef = (db, id) => doc(db, 'campaignAudit', id);
  it('reads an unprovisioned document as no campaigns, then creates revision 1 with a matching audit', async () => {
    const db = owner();
    expect(await readCampaigns()).toEqual({ revision: 0, operationId: null, specials: [] });
    expect(await saveCampaigns(db, 'owner', { expectedRevision: 0, operationId: 'c1', specials: [special()] }, products)).toEqual({ kind: 'saved', revision: 1 });
    const raw = (await getDocFromServer(campaignsRef(db))).data();
    const audit = (await getDocFromServer(campaignAuditRef(db, 'c1'))).data();
    expect(raw.revision).toBe(1);
    expect(audit.snapshot).toEqual(raw);
    expect(audit.createdAt.isEqual(raw.updatedAt)).toBe(true);
    expect((await readCampaigns()).specials).toEqual([special()]);
  });
  it('updates by exactly one revision, ignores unchanged drafts and reports an already committed retry', async () => {
    const db = owner();
    const first = { expectedRevision: 0, operationId: 'c1', specials: [special()] };
    await saveCampaigns(db, 'owner', first, products);
    expect(await saveCampaigns(db, 'owner', first, products)).toEqual({ kind: 'already_committed', revision: 1 });
    expect(await saveCampaigns(db, 'owner', { expectedRevision: 1, operationId: 'c2', specials: [special()] }, products)).toEqual({ kind: 'unchanged', revision: 1 });
    expect(await saveCampaigns(db, 'owner', { expectedRevision: 1, operationId: 'c3', specials: [special({ enabled: false })] }, products)).toEqual({ kind: 'saved', revision: 2 });
    await expect(saveCampaigns(db, 'owner', { expectedRevision: 2, operationId: 'c1', specials: [] }, products)).rejects.toThrow();
    expect((await getDocFromServer(campaignAuditRef(db, 'c2'))).exists()).toBe(false);
  });
  it('recovers an exact earlier campaign save after a later revision and rejects reused operation IDs', async () => {
    const db = owner(), other = env.authenticatedContext('second').firestore();
    const first = { expectedRevision: 0, operationId: 'c-first', specials: [special()] };
    expect(await saveCampaigns(db, 'owner', first, products)).toEqual({ kind: 'saved', revision: 1 });
    await expect(saveCampaigns(db, 'owner', { ...first, specials: [] }, products)).rejects.toThrow();
    await expect(saveCampaigns(db, 'owner', { ...first, expectedRevision: 1 }, products)).rejects.toThrow();
    await expect(saveCampaigns(other, 'second', first, products)).rejects.toThrow();
    const second = { expectedRevision: 1, operationId: 'c-second', specials: [special({ enabled: false })] };
    expect(await saveCampaigns(other, 'second', second, products)).toEqual({ kind: 'saved', revision: 2 });
    expect(await saveCampaigns(db, 'owner', first, products)).toEqual({ kind: 'already_committed', revision: 1 });
    expect(await readCampaigns()).toMatchObject({ revision: 2, specials: second.specials });
    expect((await getDocFromServer(campaignAuditRef(db, 'c-first'))).data().snapshot.specials).toEqual(first.specials);
  });
  it('rejects inconsistent campaign audit metadata without accepting or changing a save', async () => {
    const db = owner();
    const first = { expectedRevision: 0, operationId: 'c-audit', specials: [special()] };
    await saveCampaigns(db, 'owner', first, products);
    await env.withSecurityRulesDisabled(async context => {
      const ref = campaignAuditRef(context.firestore(), 'c-audit');
      const audit = (await getDocFromServer(ref)).data();
      await setDoc(ref, { ...audit, createdAt: stamp });
    });
    await expect(saveCampaigns(db, 'owner', first, products)).rejects.toThrow();
    expect((await readCampaigns()).revision).toBe(1);
  });
  it('does not overwrite a competing editor and rejects invalid or unauthorised saves', async () => {
    const a = owner(), b = env.authenticatedContext('second').firestore();
    await saveCampaigns(a, 'owner', { expectedRevision: 0, operationId: 'c1', specials: [special()] }, products);
    expect(await saveCampaigns(b, 'second', { expectedRevision: 0, operationId: 'c9', specials: [] }, products)).toEqual({ kind: 'conflict', revision: 1 });
    await expect(saveCampaigns(a, 'owner', { expectedRevision: 1, operationId: 'bad', specials: [special({ headline: 'Flat 10% off' })] }, products)).rejects.toThrow();
    const other = env.authenticatedContext('other').firestore();
    await expect(saveCampaigns(other, 'other', { expectedRevision: 1, operationId: 'c5', specials: [] }, products)).rejects.toThrow();
    expect((await readCampaigns()).revision).toBe(1);
  });
});
