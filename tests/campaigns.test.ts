import { describe, expect, it } from 'vitest';
import { products } from '../src/data/products';
import { MAX_HEADLINE, MAX_SPECIALS, normalizeSpecials, parseCampaigns, sameSpecials, eligibleSpecials } from '../src/lib/catalogue/campaigns';

const ok = { productId: 'mutton-bone', headline: 'Fresh mutton with bone today', enabled: true };
const run = (value: unknown) => normalizeSpecials(value, products);

describe('campaign specials contract', () => {
  it('accepts up to three known products and trims plain headlines', () => {
    expect(run([{ ...ok, headline: '  Fresh today  ' }])).toEqual([{ ...ok, headline: 'Fresh today' }]);
    expect(run([])).toEqual([]);
    expect(run([ok, { ...ok, productId: 'boneless' }, { ...ok, productId: 'leg', enabled: false }])).toHaveLength(MAX_SPECIALS);
  });
  it.each([
    ['more than three', [ok, { ...ok, productId: 'boneless' }, { ...ok, productId: 'leg' }, { ...ok, productId: 'liver' }]],
    ['unknown product', [{ ...ok, productId: 'wagyu' }]],
    ['duplicate product', [ok, ok]],
    ['empty headline', [{ ...ok, headline: '   ' }]],
    ['overlong headline', [{ ...ok, headline: 'x'.repeat(MAX_HEADLINE + 1) }]],
    ['percentage claim', [{ ...ok, headline: 'Flat 10% off' }]],
    ['price claim', [{ ...ok, headline: 'Only ₹500' }]],
    ['control character', [{ ...ok, headline: 'Fresh\u0000today' }]],
    ['leading control character', [{ ...ok, headline: '\tFresh today' }]],
    ['trailing control character', [{ ...ok, headline: 'Fresh today\n' }]],
    ['raw overlong headline', [{ ...ok, headline: ' '+ 'x'.repeat(MAX_HEADLINE) }]],
    ['non-boolean enabled', [{ ...ok, enabled: 'yes' }]],
    ['extra field', [{ ...ok, discountPercent: 10 }]],
    ['missing field', [{ productId: 'leg', headline: 'Hi' }]],
    ['not an array', { 0: ok }],
    ['inherited keys', [Object.assign(Object.create({ enabled: true }), { productId: 'leg', headline: 'Hi' })]],
  ])('rejects %s', (_name, value) => { expect(() => run(value)).toThrow(); });
  it('compares specials by value', () => {
    expect(sameSpecials([ok], [{ ...ok }])).toBe(true);
    expect(sameSpecials([ok], [{ ...ok, enabled: false }])).toBe(false);
    expect(sameSpecials([ok], [])).toBe(false);
  });
});

describe('campaign document parsing', () => {
  const doc = { schemaVersion: 1, revision: 2, operationId: 'op-2', specials: [ok] };
  it('parses an exact document', () => {
    expect(parseCampaigns(doc, products)).toEqual({ revision: 2, operationId: 'op-2', specials: [ok] });
  });
  it.each([
    ['wrong schema', { ...doc, schemaVersion: 2 }],
    ['zero revision', { ...doc, revision: 0 }],
    ['fractional revision', { ...doc, revision: 1.5 }],
    ['bad operation id', { ...doc, operationId: 'has space' }],
    ['extra key', { ...doc, extra: 1 }],
    ['invalid special', { ...doc, specials: [{ ...ok, productId: 'nope' }] }],
  ])('rejects %s', (_name, value) => { expect(() => parseCampaigns(value, products)).toThrow(); });
});


describe('campaign stock eligibility', () => {
  const product = products.find(p => p.id === ok.productId)!;
  const catalogue = (stockQuantity: number | null, enabled = true, availability: 'available' | 'sold_out' | 'ask' = 'available', acceptingRequests = true) => ({schemaVersion: 1 as const, revision: 1, updatedAt: 0, operationId: 'fixture', acceptingRequests, showPrices: false, offers: {[product.id]: {enabled, availability, stockQuantity, pricePaise: null, priceVisibility: 'ask' as const, priceUpdatedAt: 0, availabilityUpdatedAt: 0}}});
  it('hides zero and below-minimum stock', () => {
    for (const stock of [0, product.step - 1]) expect(eligibleSpecials([ok], catalogue(stock), products)).toEqual([]);
  });
  it('allows exact minimum and unknown stock without implying confirmed availability', () => {
    for (const stock of [product.step, null]) expect(eligibleSpecials([ok], catalogue(stock), products)).toEqual([ok]);
  });
  it('hides disabled, sold-out, closed and missing catalogue states', () => {
    for (const state of [catalogue(null,false), catalogue(null,true,'sold_out'), catalogue(null,true,'available',false), null]) expect(eligibleSpecials([ok], state, products)).toEqual([]);
    expect(eligibleSpecials([{...ok,enabled:false}], catalogue(null), products)).toEqual([]);
  });
});


import { CampaignSession } from '../src/lib/catalogue/campaigns';
describe('campaign freshness', () => {
  it('deduplicates concurrent reads and expires after 60 seconds', async () => {
    let now = 0, reads = 0;
    const session = new CampaignSession(async () => { reads++; return {revision:1,operationId:'fixture',specials:[ok]}; }, () => now);
    const first = session.refresh();
    expect(session.refresh()).toBe(first);
    await first;
    expect(reads).toBe(1);
    expect(session.current()).toEqual([ok]);
    now = 60000;
    expect(session.needsRefresh()).toBe(true);
    expect(session.current()).toEqual([]);
  });
  it('clears previous campaigns during refresh, failure and removal', async () => {
    let result: 'active' | 'failed' | 'removed' = 'active';
    const session = new CampaignSession(async () => {
      if (result === 'failed') throw Error('offline');
      return {revision:1,operationId:'fixture',specials:result === 'active' ? [ok] : []};
    });
    await session.refresh(); expect(session.current()).toEqual([ok]);
    result = 'failed'; const pending = session.refresh(); expect(session.current()).toEqual([]);
    await pending; expect(session.current()).toEqual([]); expect(session.needsRefresh()).toBe(true);
    result = 'removed'; await session.refresh(); expect(session.current()).toEqual([]); expect(session.needsRefresh()).toBe(false);
  });
});
