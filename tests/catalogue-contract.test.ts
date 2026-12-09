import { describe, expect, it } from 'vitest';
import { products } from '../src/data/products';
import { parseCatalogue, publicationProblems, displayedRate, assessQuantity } from '../src/lib/catalogue/contract';
import type { Product } from '../src/lib/order/order';

// Synthetic fixture; never seed or publish these values to the real shop.
const approved: Product[] = products.map((p) => ({ ...p, pricingBasis: p.unit === 'g' ? 'kg' : p.unit }));
const offer = () => ({ enabled: true, pricePaise: 100_000, priceVisibility: 'inherit', availability: 'available', stockQuantity: 1500 as number | null, priceUpdatedAt: 100, availabilityUpdatedAt: 100 });
const fixture = () => ({ schemaVersion: 1, revision: 1, updatedAt: 100, operationId: 'test-operation-001', acceptingRequests: true, showPrices: true, offers: Object.fromEntries(products.map((p) => [p.id, offer()])) });

describe('catalogue boundary', () => {
  it('accepts all 18 offers and allows explicit unknown stock', () => {
    const input = fixture();
    input.offers['mutton-bone'].stockQuantity = null;
    const catalogue = parseCatalogue(input, approved);
    expect(Object.keys(catalogue.offers).length).toBe(18);
    expect(catalogue.offers['mutton-bone'].stockQuantity).toBe(null);
  });
  it('ignores the retired desi offer in older documents but still rejects any other extra offer', () => {
    const old = fixture() as ReturnType<typeof fixture> & { offers: Record<string, ReturnType<typeof offer>> };
    old.offers.desi = offer();
    expect(Object.keys(parseCatalogue(old, approved).offers)).not.toContain('desi');
    old.offers.other = offer();
    expect(() => parseCatalogue(old, approved)).toThrow();
  });
  it('reads a document saved before the newer products as disabled, ask-only offers, and still rejects missing older ones', () => {
    const added = ['shoulder', 'chops', 'neck', 'loin', 'mince', 'boneless-chicken'];
    const old = fixture();
    for (const id of added) delete (old.offers as Record<string, unknown>)[id];
    const parsed = parseCatalogue(old, approved);
    expect(Object.keys(parsed.offers)).toHaveLength(18);
    for (const id of added) {
      expect(parsed.offers[id]).toEqual({ enabled: false, pricePaise: null, priceVisibility: 'ask', availability: 'ask', stockQuantity: null, priceUpdatedAt: 0, availabilityUpdatedAt: 0 });
      expect(assessQuantity(parsed, approved.find((p) => p.id === id)!, 500)).toEqual({ kind: 'blocked', reason: 'disabled' });
    }
    delete (old.offers as Record<string, unknown>)['mutton-bone'];
    expect(() => parseCatalogue(old, approved)).toThrow();
  });
  it('rejects missing, extra and malformed fields, invalid product IDs and actor identity', () => {
    for (const input of [
      { ...fixture(), actorUid: 'private' },
      { ...fixture(), revision: 1.5 },
      { ...fixture(), updatedAt: Infinity },
      { ...fixture(), operationId: '../other' },
      { ...fixture(), showPrices: 'true' },
      { ...fixture(), offers: { ...fixture().offers, other: offer() } },
      { ...fixture(), offers: {} },
      { ...fixture(), offers: { ...fixture().offers, 'mutton-bone': { ...offer(), pricePaise: -1 } } },
      { ...fixture(), offers: { ...fixture().offers, 'mutton-bone': { ...offer(), stockQuantity: 1.5 } } },
      { ...fixture(), offers: { ...fixture().offers, 'mutton-bone': { ...offer(), availability: 'yes' } } },
      { ...fixture(), offers: { ...fixture().offers, 'mutton-bone': { ...offer(), priceUpdatedAt: 101 } } },
      { ...fixture(), offers: { ...fixture().offers, 'mutton-bone': { ...offer(), unexpected: true } } },
    ]) expect(() => parseCatalogue(input, approved)).toThrow();
  });
  it('does not turn an absent rate into an intentional ask-rate setting', () => {
    const raw = fixture();
    const id = 'mutton-bone';
    const input = { ...raw, showPrices: false, offers: { ...raw.offers, [id]: { ...offer(), pricePaise: null } } };
    const catalogue = parseCatalogue(input, approved);
    expect(displayedRate(catalogue, id)).toEqual({ kind: 'missing' });
    expect(publicationProblems(catalogue, approved).length).toBe(1);
    const explicit = parseCatalogue({ ...input, offers: { ...input.offers, [id]: { ...input.offers[id], priceVisibility: 'ask' } } }, approved);
    expect(displayedRate(explicit, id)).toEqual({ kind: 'ask' });
    expect(publicationProblems(explicit, approved)).toEqual([]);
  });
  it('blocks publication with unconfirmed charging units even if prices are present', () => {
    const locked = products.map((p) => p.id === 'kidney' ? { ...p, pricingBasis: null } : p);
    const catalogue = parseCatalogue(fixture(), locked);
    const problems=publicationProblems(catalogue,locked);
    expect(problems).toContain('kidney: charging basis unconfirmed');
    expect(problems).toEqual([
      'kidney: charging basis unconfirmed',
      ...['kidney','live-chicken','skinless','boneless-chicken'].map(id=>id+': leave rate blank and explicitly select Ask for rate'),
    ]);
  });
  it('shipped products leave only the opted-in chicken ask-only; kidney and the mutton cuts have confirmed bases', () => {
    const catalogue = parseCatalogue(fixture(), products);
    expect(publicationProblems(catalogue, products)).toEqual(['live-chicken','skinless','boneless-chicken'].map(id=>id+': leave rate blank and explicitly select Ask for rate'));
    expect(Object.fromEntries(products.filter((p) => ['kidney','shoulder','chops','neck','loin','mince'].includes(p.id)).map((p) => [p.id, p.pricingBasis]))).toEqual({ kidney: 'piece', shoulder: 'kg', chops: 'kg', neck: 'kg', loin: 'kg', mince: 'kg' });
  });
  it('permits only explicit null ask rates for opted-in unresolved charging bases', () => {
    const id='live-chicken';
    const policy:Product[]=approved.map(p=>p.id===id?{...p,pricingBasis:null,allowUnconfirmedAsk:true}:p);
    for(const change of [{pricePaise:100000,priceVisibility:'ask'},{pricePaise:100000,priceVisibility:'show'},{pricePaise:null,priceVisibility:'inherit'},{pricePaise:null,priceVisibility:'show'}]){
      const raw=fixture();
      const catalogue=parseCatalogue({...raw,offers:{...raw.offers,[id]:{...offer(),...change}}},policy);
      expect(publicationProblems(catalogue,policy)).toContain(id+': leave rate blank and explicitly select Ask for rate');
    }
    const raw=fixture();
    const candidate=parseCatalogue({...raw,offers:{...raw.offers,[id]:{...offer(),pricePaise:null,priceVisibility:'ask'}}},policy);
    expect(publicationProblems(candidate,policy)).toEqual([]);
    expect(publicationProblems(candidate,policy.map(p=>p.id===id?{...p,allowUnconfirmedAsk:undefined}:p))).toContain(id+': charging basis unconfirmed');
  });
  it('respects explicit visibility overrides without modifying saved prices', () => {
    const raw = fixture();
    const catalogue = parseCatalogue({ ...raw, showPrices: false, offers: { ...raw.offers, 'mutton-bone': { ...offer(), priceVisibility: 'show' } } }, approved);
    expect(displayedRate(catalogue, 'mutton-bone')).toEqual({ kind: 'visible', pricePaise: 100_000 });
    expect(displayedRate(catalogue, 'boneless')).toEqual({ kind: 'ask' });
    expect(catalogue.offers.boneless.pricePaise).toBe(100_000);
  });
  it('blocks zero/insufficient stock and invalid increments without reserving stock', () => {
    const raw = fixture();
    const p = approved[0];
    const catalogue = parseCatalogue(raw, approved);
    expect(assessQuantity(catalogue, p, 500)).toEqual({ kind: 'requestable', confirmationRequired: false });
    expect(assessQuantity(catalogue, p, 501)).toEqual({ kind: 'blocked', reason: 'invalid_quantity' });
    expect(assessQuantity(catalogue, p, 2000)).toEqual({ kind: 'blocked', reason: 'insufficient_stock' });
    expect(catalogue.offers[p.id].stockQuantity).toBe(1500);
    for (const stockQuantity of [0, null]) {
      const next = parseCatalogue({ ...raw, offers: { ...raw.offers, [p.id]: { ...offer(), stockQuantity } } }, approved);
      expect(assessQuantity(next, p, 500)).toEqual(stockQuantity === 0 ? { kind: 'blocked', reason: 'insufficient_stock' } : { kind: 'requestable', confirmationRequired: true });
    }
  });
  it('blocks disabled products, explicit sold-out state and closed request intake', () => {
    const raw = fixture();
    const p = approved[0];
    for (const [change, reason] of [[{ enabled: false }, 'disabled'], [{ availability: 'sold_out' }, 'sold_out']] as const) {
      const c = parseCatalogue({ ...raw, offers: { ...raw.offers, [p.id]: { ...offer(), ...change } } }, approved);
      expect(assessQuantity(c, p, 500)).toEqual({ kind: 'blocked', reason });
    }
    expect(assessQuantity(parseCatalogue({ ...raw, acceptingRequests: false }, approved), p, 500)).toEqual({ kind: 'blocked', reason: 'closed' });
  });
});

it('publishes daily chicken only as explicit unpriced enquiries under actual metadata',()=>{
  const ids=['live-chicken','skinless'];
  const policy:Product[]=products.map(p=>ids.includes(p.id)?p:{...p,pricingBasis:p.unit==='g'?'kg':p.unit});
  const source=fixture();
  const raw={...source,offers:Object.fromEntries(Object.entries(source.offers).map(([id,o])=>[id,ids.includes(id)?{...o,pricePaise:null,priceVisibility:'ask'}:o]))};
  const catalogue=parseCatalogue(raw,policy);
  expect(publicationProblems(catalogue,policy)).toEqual([]);
  for(const id of ids){
    const priced=parseCatalogue({...raw,offers:{...raw.offers,[id]:{...raw.offers[id],pricePaise:100000}}},policy);
    expect(publicationProblems(priced,policy)).toContain(id+': leave rate blank and explicitly select Ask for rate');
  }
});
