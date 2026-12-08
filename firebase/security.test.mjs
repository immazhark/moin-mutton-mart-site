import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore';

const projectId = 'demo-moin-security';
if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8088') {
  throw new Error('Refusing to run against anything except the local Firestore emulator on port 8088.');
}
const ids = ['mutton-bone', 'boneless', 'leg', 'liver', 'liver-set', 'kidney', 'boti', 'brain', 'head', 'paya', 'live-chicken', 'skinless', 'desi'];
const newIds = ['shoulder', 'chops', 'neck', 'loin', 'mince', 'boneless-chicken'];
const unpricedOffer = id => ['kidney', 'live-chicken', 'skinless', 'desi'].includes(id);
const oldTime = Timestamp.fromMillis(1000);
const fixture = () => ({
  schemaVersion: 1, revision: 1, updatedAt: oldTime, operationId: 'bootstrap',
  acceptingRequests: true, showPrices: true,
  offers: Object.fromEntries(ids.map(id => [id, {
    enabled: true, pricePaise: unpricedOffer(id) ? null : 100000, priceVisibility: unpricedOffer(id) ? 'ask' : 'inherit',
    availability: 'available', stockQuantity: null,
    priceUpdatedAt: oldTime, availabilityUpdatedAt: oldTime,
  }])),
});
const next = (operationId = 'op-1') => {
  const value = fixture();
  value.revision = 2;
  value.operationId = operationId;
  value.updatedAt = serverTimestamp();
  for (const [id, offer] of Object.entries(value.offers)) {
    if (!unpricedOffer(id)) offer.pricePaise = 110000;
    offer.stockQuantity = 100;
    offer.priceUpdatedAt = serverTimestamp();
    offer.availabilityUpdatedAt = serverTimestamp();
  }
  return value;
};
const withNew = (operationId, price = 110000) => {
  const value = next(operationId);
  for (const id of newIds) {
    value.offers[id] = { enabled: true, pricePaise: price, priceVisibility: 'inherit', availability: 'available', stockQuantity: 100,
      priceUpdatedAt: serverTimestamp(), availabilityUpdatedAt: serverTimestamp() };
  }
  return value;
};
let env;
const owner = () => env.authenticatedContext('owner').firestore();
const anonymous = () => env.unauthenticatedContext().firestore();
const catalogue = db => doc(db, 'public', 'catalogue');
const audit = (db, id) => doc(db, 'audit', id);
const auditValue = (value, actorUid = 'owner') => ({
  actorUid, createdAt: serverTimestamp(), previousRevision: value.revision - 1, snapshot: value,
});
const extraValue = (actorUid = 'owner') => ({ actorUid, createdAt: serverTimestamp() });
const hasNew = value => newIds.some(id => id in value.offers);
function publish(db, value = next(), record = auditValue(value), extra = hasNew(value) ? extraValue() : null) {
  const batch = writeBatch(db);
  batch.set(catalogue(db), value);
  batch.set(audit(db, value.operationId), record);
  if (extra) batch.set(doc(db, 'auditExtra', value.operationId), extra);
  return batch.commit();
}

before(async () => {
  const rules = process.env.RULES_DENY_ALL === '1'
    ? "rules_version = '2'; service cloud.firestore { match /databases/{database}/documents { match /{document=**} { allow read, write: if false; } } }"
    : readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
  env = await initializeTestEnvironment({ projectId, firestore: { host: '127.0.0.1', port: 8088, rules } });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await Promise.all([
      setDoc(catalogue(db), fixture()),
      setDoc(doc(db, 'admins', 'owner'), { active: true }),
      setDoc(doc(db, 'admins', 'revoked'), { active: false }),
      setDoc(doc(db, 'private', 'secret'), { private: true }),
    ]);
  });
});
after(async () => { await env?.cleanup(); });

test('authorised owner publishes all 13 offers with matching audit atomically', async () => {
  const db = owner();
  await assertSucceeds(publish(db));
  const result = (await assertSucceeds(getDoc(catalogue(db)))).data();
  const record = (await assertSucceeds(getDoc(audit(db, 'op-1')))).data();
  assert.equal(result.revision, 2);
  assert.equal(Object.keys(result.offers).length, 13);
  assert.equal(record.actorUid, 'owner');
  assert.equal(record.previousRevision, 1);
  assert.deepEqual(record.snapshot, result);
  assert.ok(record.createdAt.isEqual(result.updatedAt));
});
test('public can get only the known public catalogue, not list or read private records', async () => {
  const db = anonymous();
  await assertSucceeds(getDoc(catalogue(db)));
  await assertFails(getDocs(collection(db, 'public')));
  await assertFails(getDoc(doc(db, 'admins', 'owner')));
  await assertFails(getDoc(audit(db, 'op-1')));
  await assertFails(getDoc(doc(db, 'private', 'secret')));
});
test('anonymous, non-member and revoked administrators cannot publish', async () => {
  for (const db of [anonymous(), env.authenticatedContext('other').firestore(), env.authenticatedContext('revoked').firestore()]) {
    await assertFails(publish(db));
  }
});
test('membership is private and cannot be self-granted, changed or deleted', async () => {
  const db = owner();
  await assertSucceeds(getDoc(doc(db, 'admins', 'owner')));
  await assertFails(getDoc(doc(db, 'admins', 'revoked')));
  await assertFails(getDocs(collection(db, 'admins')));
  await assertFails(updateDoc(doc(db, 'admins', 'owner'), { active: false }));
  await assertFails(deleteDoc(doc(db, 'admins', 'owner')));
  const other = env.authenticatedContext('other').firestore();
  await assertFails(setDoc(doc(other, 'admins', 'other'), { active: true }));
});
test('catalogue and audit cannot be created separately, deleted or rewritten', async () => {
  const db = owner();
  const value = next();
  await assertFails(setDoc(catalogue(db), value));
  await assertFails(setDoc(audit(db, value.operationId), auditValue(value)));
  await assertFails(deleteDoc(catalogue(db)));
  await assertSucceeds(publish(db, value));
  await assertFails(updateDoc(audit(db, value.operationId), { actorUid: 'other' }));
  await assertFails(deleteDoc(audit(db, value.operationId)));
  await assertFails(publish(db, value));
});
test('audit actor, snapshot, previous revision and timestamp must match publication', async () => {
  const db = owner();
  const value = next();
  await assertFails(publish(db, value, auditValue(value, 'other')));
  await assertFails(publish(db, value, { ...auditValue(value), previousRevision: 0 }));
  await assertFails(publish(db, value, { ...auditValue(value), createdAt: oldTime }));
  await assertFails(publish(db, value, { ...auditValue(value), snapshot: { ...value, showPrices: false } }));
  await assertFails(publish(db, value, { ...auditValue(value), extra: true }));
});
test('stale revision and forged timestamps are denied', async () => {
  const db = owner();
  await assertFails(publish(db, { ...next(), revision: 3 }));
  await assertFails(publish(db, { ...next(), updatedAt: oldTime }));
  const value = next();
  value.offers['mutton-bone'].priceUpdatedAt = oldTime;
  await assertFails(publish(db, value));
  const value2 = next();
  value2.offers['mutton-bone'].availabilityUpdatedAt = oldTime;
  await assertFails(publish(db, value2));
});
test('exact schema, offer IDs, types, numeric bounds and explicit ask rates are enforced', async () => {
  const db = owner();
  const badValues = [
    v => { v.actorUid = 'private'; },
    v => { delete v.showPrices; },
    v => { v.acceptingRequests = 'true'; },
    v => { v.operationId = 'bad.id'; },
    v => { delete v.offers.paya; },
    v => { v.offers.extra = v.offers.paya; },
    v => { v.offers.paya.extra = 1; },
    v => { v.offers.paya.pricePaise = null; },
    v => { v.offers.paya.pricePaise = 0; },
    v => { v.offers.paya.pricePaise = 10000001; },
    v => { v.offers.paya.pricePaise = 1.5; },
    v => { v.offers.paya.stockQuantity = -1; },
    v => { v.offers.paya.stockQuantity = 1000000001; },
    v => { v.offers.paya.availability = 'yes'; },
    v => { v.offers.paya.priceVisibility = 'hidden'; },
  ];
  for (const mutate of badValues) {
    const value = next();
    mutate(value);
    await assertFails(publish(db, value));
  }
  const value = next();
  value.offers.paya.pricePaise = null;
  value.offers.paya.priceVisibility = 'ask';
  value.offers.paya.stockQuantity = 0;
  await assertSucceeds(publish(db, value));
});
test('unchanged fields may retain their earlier timestamps while revision advances', async () => {
  const db = owner();
  const value = { ...fixture(), revision: 2, operationId: 'op-unchanged', updatedAt: serverTimestamp(), showPrices: false };
  await assertSucceeds(publish(db, value));
});

test('desi may be omitted or kept, but never priced', async () => {
  const db = owner();
  const without = next('op-nodesi');
  delete without.offers.desi;
  await assertSucceeds(publish(db, without));
  const priced = next('op-priced');
  priced.revision = 3;
  await assertSucceeds(publish(db, priced));
  const bad = next('op-bad');
  bad.revision = 4;
  bad.offers.desi.pricePaise = 5000;
  bad.offers.desi.priceVisibility = 'inherit';
  await assertFails(publish(db, bad));
});
test('every offer in both validation partitions rejects invalid prices', async () => {
  const db = owner();
  for (const id of ids) {
    const value = next();
    value.offers[id].pricePaise = -1;
    await assertFails(publish(db, value));
  }
  await assertSucceeds(publish(db));
});

test('active membership must be a literal boolean and never grants collection or private writes', async () => {
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'admins', 'malformed'), { active: 'true' });
  });
  await assertFails(publish(env.authenticatedContext('malformed').firestore()));
  const db = owner();
  await assertFails(getDocs(collection(db, 'audit')));
  await assertFails(getDoc(doc(db, 'private', 'secret')));
  await assertFails(setDoc(doc(db, 'public', 'another'), fixture()));
  await assertFails(setDoc(doc(db, 'private', 'another'), { active: true }));
  await assertSucceeds(publish(db));
});
test('an existing operation ID cannot be reused with a newer revision', async () => {
  const db = owner();
  await assertSucceeds(publish(db));
  const value = next('op-1');
  value.revision = 3;
  await assertFails(publish(db, value));
  const after = (await assertSucceeds(getDoc(catalogue(db)))).data();
  assert.equal(after.revision, 2);
});

// ---- Campaigns: owner-controlled daily specials (no prices, percentages or discounts) ----
const campaigns = db => doc(db, 'public', 'campaigns');
const campaignAudit = (db, id) => doc(db, 'campaignAudit', id);
const special = (over = {}) => ({ productId: 'mutton-bone', headline: 'Fresh mutton with bone today', enabled: true, ...over });
const campaignDoc = (over = {}) => ({
  schemaVersion: 1, revision: 1, updatedAt: serverTimestamp(), operationId: 'camp-1', specials: [special()], ...over,
});
const campaignRecord = (value, previousRevision = 0, actorUid = 'owner') => ({
  actorUid, createdAt: serverTimestamp(), previousRevision, snapshot: value,
});
function publishCampaigns(db, value = campaignDoc(), record = campaignRecord(value, value.revision - 1)) {
  const batch = writeBatch(db);
  batch.set(campaigns(db), value);
  batch.set(campaignAudit(db, value.operationId), record);
  return batch.commit();
}
async function seedCampaigns() {
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(campaigns(context.firestore()), { schemaVersion: 1, revision: 1, updatedAt: oldTime, operationId: 'seed', specials: [] });
  });
}

test('campaigns: public may read, only an active admin may create or update with a matching audit', async () => {
  await assertSucceeds(getDoc(campaigns(anonymous())));
  await assertFails(publishCampaigns(anonymous()));
  await assertFails(publishCampaigns(env.authenticatedContext('revoked').firestore()));
  await assertSucceeds(publishCampaigns(owner()));
  const stored = (await assertSucceeds(getDoc(campaigns(anonymous())))).data();
  assert.equal(stored.revision, 1);
  assert.equal(stored.specials[0].productId, 'mutton-bone');
});

test('campaigns: audit is mandatory, exact and private; document cannot be written alone or deleted', async () => {
  const db = owner();
  await assertFails(setDoc(campaigns(db), campaignDoc()));
  const value = campaignDoc();
  await assertFails(publishCampaigns(db, value, campaignRecord(value, 0, 'someone-else')));
  await assertFails(publishCampaigns(db, value, campaignRecord(value, 5)));
  await assertFails(publishCampaigns(db, value, campaignRecord({ ...value, specials: [] }, 0)));
  await assertSucceeds(publishCampaigns(db, value));
  await assertFails(getDoc(campaignAudit(anonymous(), 'camp-1')));
  await assertSucceeds(getDoc(campaignAudit(db, 'camp-1')));
  await assertFails(deleteDoc(campaigns(db)));
  await assertFails(setDoc(campaignAudit(db, 'camp-1'), campaignRecord(value, 0)));
});

test('campaigns: revision advances by exactly one, stale or reused operations are denied', async () => {
  const db = owner();
  await seedCampaigns();
  await assertFails(publishCampaigns(db, campaignDoc({ revision: 3, operationId: 'skip' })));
  await assertFails(publishCampaigns(db, campaignDoc({ revision: 1, operationId: 'stale' })));
  await assertFails(publishCampaigns(db, campaignDoc({ revision: 2, operationId: 'seed' })));
  await assertSucceeds(publishCampaigns(db, campaignDoc({ revision: 2, operationId: 'ok-2' })));
});

test('campaigns: exact schema, known products, at most three specials, bounded plain headlines', async () => {
  const db = owner();
  const bad = [
    campaignDoc({ extra: true }),
    campaignDoc({ schemaVersion: 2 }),
    campaignDoc({ specials: [special({ productId: 'unknown' })] }),
    campaignDoc({ specials: [special({ headline: '' })] }),
    campaignDoc({ specials: [special({ headline: 'x'.repeat(61) })] }),
    campaignDoc({ specials: [special({ enabled: 'yes' })] }),
    campaignDoc({ specials: [{ ...special(), discountPercent: 10 }] }),
    campaignDoc({ specials: [special(), special({ productId: 'boneless' }), special({ productId: 'leg' }), special({ productId: 'liver' })] }),
    campaignDoc({ operationId: 'has space' }),
  ];
  for (const [i, value] of bad.entries()) {
    value.operationId = value.operationId === 'has space' ? 'has space' : 'bad-' + i;
    await assertFails(publishCampaigns(db, value, campaignRecord(value, 0)));
  }
  const three = campaignDoc({ operationId: 'three', specials: [special(), special({ productId: 'boneless' }), special({ productId: 'leg', enabled: false })] });
  await assertSucceeds(publishCampaigns(db, three));
});

test('campaigns: unverified discounts and prices cannot be published in headlines', async () => {
  const db = owner();
  for (const [i, headline] of ['Flat 10% off', 'Only ₹500 today', '10 % discount'].entries()) {
    const value = campaignDoc({ operationId: 'claim-' + i, specials: [special({ headline })] });
    await assertFails(publishCampaigns(db, value, campaignRecord(value, 0)));
  }
});


test('campaigns: reject duplicate product IDs even with different headlines or enabled states', async () => {
  const db = owner();
  for (const specials of [[special(), special({headline:'Another headline',enabled:false})], [special(),special({productId:'leg'}),special()], [special({productId:'leg'}),special(),special()]]) {
    await assertFails(publishCampaigns(db, campaignDoc({specials})));
  }
});
test('campaigns: reject whitespace-only and embedded ASCII control characters', async () => {
  const db = owner();
  for (const headline of ['   ', '\t', 'Fresh\n today', 'Fresh\u0000today', 'Fresh\u007ftoday']) {
    await assertFails(publishCampaigns(db, campaignDoc({specials:[special({headline})]})));
  }
  await assertSucceeds(publishCampaigns(db, campaignDoc({specials:[special({headline:'Fresh today'})]})));
});

test('retired desi may only ever be an explicit ask, even when hidden by display settings', async () => {
  const db = owner();
  for (const priceVisibility of ['ask', 'show', 'inherit']) {
    const value = next('denied-desi-' + priceVisibility);
    value.showPrices = false;
    value.offers.desi.pricePaise = 100000;
    value.offers.desi.priceVisibility = priceVisibility;
    await assertFails(publish(db, value));
  }
  const ok = next('desi-ask-allowed');
  ok.offers.desi.pricePaise = null;
  ok.offers.desi.priceVisibility = 'ask';
  await assertSucceeds(publish(db, ok));
});

test('chicken rates may now be saved; the app still keeps them ask-only until their unit is confirmed', async () => {
  const db = owner();
  const value = next('chicken-priced');
  for (const id of ['live-chicken', 'skinless']) {
    value.offers[id].pricePaise = 21000;
    value.offers[id].priceVisibility = 'inherit';
  }
  await assertSucceeds(publish(db, value));
});

test('new products are optional, may be added together, and are validated like the rest', async () => {
  const db = owner();
  await assertSucceeds(publish(db, withNew('op-new')));
  const stored = (await getDoc(catalogue(db))).data();
  assert.equal(Object.keys(stored.offers).length, 13 + newIds.length);
  for (const id of newIds) assert.equal(stored.offers[id].pricePaise, 110000);
  const again = withNew('op-new-2');
  again.revision = 3;
  await assertSucceeds(publish(db, again));
});

test('a brand-new offer needs request-time stamps and a valid rate', async () => {
  const db = owner();
  for (const id of newIds) {
    const stale = withNew('stale-' + id);
    stale.offers[id].priceUpdatedAt = oldTime;
    await assertFails(publish(db, stale));
    const bad = withNew('bad-' + id);
    bad.offers[id].pricePaise = -1;
    await assertFails(publish(db, bad));
    const extra = withNew('extra-' + id);
    extra.offers[id].surprise = true;
    await assertFails(publish(db, extra));
  }
  const unknown = withNew('op-unknown');
  unknown.offers.mystery = unknown.offers.mince;
  await assertFails(publish(db, unknown));
  assert.equal((await getDoc(catalogue(db))).data().revision, 1);
});

test('new products need the matching extra audit document, written once, by the same actor', async () => {
  const db = owner();
  await assertFails(publish(db, withNew('no-extra'), undefined, null));
  await assertFails(publish(db, withNew('wrong-actor'), undefined, extraValue('someone-else')));
  await assertFails(publish(db, withNew('wrong-time'), undefined, { actorUid: 'owner', createdAt: oldTime }));
  await assertFails(publish(db, withNew('extra-field'), undefined, { ...extraValue(), note: 'x' }));
  assert.equal((await getDoc(catalogue(db))).data().revision, 1);
  await assertSucceeds(publish(db, withNew('with-extra')));
  assert.equal((await getDoc(doc(db, 'auditExtra', 'with-extra'))).exists(), true);
});

test('the extra audit document cannot be created alone, read by the public, rewritten or deleted', async () => {
  const db = owner();
  await assertFails(setDoc(doc(db, 'auditExtra', 'alone'), extraValue()));
  await assertSucceeds(publish(db, withNew('real-extra')));
  await assertFails(getDoc(doc(anonymous(), 'auditExtra', 'real-extra')));
  await assertFails(updateDoc(doc(db, 'auditExtra', 'real-extra'), { actorUid: 'x' }));
  await assertFails(deleteDoc(doc(db, 'auditExtra', 'real-extra')));
});

test('a save with all 19 offers changed at once stays inside the evaluation limit', async () => {
  const db = owner();
  const value = withNew('all-changed');
  assert.equal(Object.keys(value.offers).length, 13 + newIds.length);
  await assertSucceeds(publish(db, value));
});

test('a later save that changes nothing but a display setting keeps all 19 offers within the limit', async () => {
  const db = owner();
  await assertSucceeds(publish(db, withNew('first-19')));
  const stored = (await getDoc(catalogue(db))).data();
  const again = { ...stored, revision: 3, operationId: 'second-19', updatedAt: serverTimestamp(), showPrices: !stored.showPrices };
  await assertSucceeds(publish(db, again, undefined, extraValue()));
});
