import { describe, expect, it } from 'vitest';
import { products } from '../src/data/products';
import { limitsFor, productState, reconcile } from '../src/lib/catalogue/live';
import { decodeValue, readCatalogue } from '../src/lib/catalogue/rest';
import { defaultCatalogue, type Catalogue } from '../src/lib/catalogue/schema';

const cat = (edit: (c: Catalogue) => void = () => {}): Catalogue => {
  const c = structuredClone(defaultCatalogue(products, 1000));
  edit(c);
  return c;
};
const p = (id: string) => products.find((x) => x.id === id)!;
const sel = (productId: string, quantity: number) => ({ productId, quantity, note: '' });

describe('limitsFor / productState', () => {
  it('falls back to the product defaults without a catalogue', () => {
    expect(limitsFor(p('mutton-bone'), null)).toEqual({ min: 500, step: 500, max: 10000 });
    expect(productState(null, p('paya'))).toBe('open');
  });
  it('uses live quantity options and caps by tracked stock', () => {
    const c = cat((x) => Object.assign(x.offers.liver, { minQty: 500, maxQty: 1500, stockQty: 1000 }));
    expect(limitsFor(p('liver'), c)).toEqual({ min: 500, step: 250, max: 1000 });
  });
  it('maps hidden, sold out, zero stock and not-accepting', () => {
    const c = cat((x) => {
      x.offers.kidney.enabled = false;
      x.offers.paya.availability = 'sold_out';
      x.offers.liver.stockQty = 0;
    });
    expect(productState(c, p('kidney'))).toBe('hidden');
    expect(productState(c, p('paya'))).toBe('sold_out');
    expect(productState(c, p('liver'))).toBe('sold_out');
    expect(productState(c, p('head'))).toBe('open');
    expect(productState(cat((x) => { x.acceptingRequests = false; }), p('head'))).toBe('closed');
  });
});

describe('reconcile', () => {
  it('leaves a valid basket alone', () => {
    const items = [sel('mutton-bone', 1000)];
    expect(reconcile(products, items, cat())).toEqual({ items, notes: [], blocked: false });
  });
  it('does nothing when the check failed (no catalogue)', () => {
    expect(reconcile(products, [sel('paya', 3)], null).notes).toEqual([]);
  });
  it('removes unavailable items and says so', () => {
    const r = reconcile(products, [sel('paya', 2), sel('head', 1)], cat((x) => { x.offers.paya.availability = 'sold_out'; }));
    expect(r.items.map((i) => i.productId)).toEqual(['head']);
    expect(r.notes).toEqual(['Paya is not available right now and will be removed.']);
  });
  it('reduces a quantity above the live maximum', () => {
    const r = reconcile(products, [sel('mutton-bone', 5000)], cat((x) => { x.offers['mutton-bone'].maxQty = 2000; }));
    expect(r.items[0].quantity).toBe(2000);
    expect(r.notes[0]).toContain('changes from 5 kg to 2 kg');
  });
  it('raises a quantity only to the live minimum', () => {
    const r = reconcile(products, [sel('liver', 250)], cat((x) => { x.offers.liver.minQty = 500; }));
    expect(r.items[0].quantity).toBe(500);
  });
  it('snaps an off-grid quantity down to the live step', () => {
    const r = reconcile(products, [sel('mutton-bone', 1500)], cat((x) => {
      Object.assign(x.offers['mutton-bone'], { stepQty: 1000, minQty: 1000, maxQty: 10000 });
    }));
    expect(r.items[0].quantity).toBe(1000);
  });
  it('blocks the whole request when the shop is not accepting', () => {
    expect(reconcile(products, [sel('paya', 1)], cat((x) => { x.acceptingRequests = false; })).blocked).toBe(true);
  });
});

describe('REST read', () => {
  const enc = (v: unknown): unknown =>
    v === null ? { nullValue: null }
    : typeof v === 'boolean' ? { booleanValue: v }
    : typeof v === 'number' ? { integerValue: String(v) }
    : typeof v === 'string' ? { stringValue: v }
    : { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, enc(x)])) } };
  const wire = (c: Catalogue) => ({ fields: (enc(c) as { mapValue: { fields: unknown } }).mapValue.fields });
  const ok = (body: unknown) => (async () => new Response(JSON.stringify(body), { status: 200 })) as unknown as typeof fetch;

  it('decodes timestamps to epoch ms and integers to numbers', () => {
    expect(decodeValue({ timestampValue: '2026-11-26T10:00:00.123456Z' })).toBe(Date.parse('2026-11-26T10:00:00.123Z'));
    expect(decodeValue({ integerValue: '85000' })).toBe(85000);
    expect(() => decodeValue({ doubleValue: 1.5 })).toThrow();
  });
  it('returns a valid catalogue', async () => {
    const c = cat();
    expect(await readCatalogue(products, { projectId: 'x', fetchImpl: ok(wire(c)) })).toEqual(c);
  });
  it('rejects an invalid document, an error status and a network failure', async () => {
    const bad = cat((x) => { x.offers.paya.pricePaise = 0; });
    await expect(readCatalogue(products, { projectId: 'x', fetchImpl: ok(wire(bad)) })).rejects.toThrow(/invalid catalogue/);
    await expect(readCatalogue(products, { projectId: 'x', fetchImpl: (async () => new Response('{}', { status: 503 })) as unknown as typeof fetch })).rejects.toThrow(/503/);
    await expect(readCatalogue(products, { projectId: 'x', fetchImpl: (async () => { throw new TypeError('offline'); }) as unknown as typeof fetch })).rejects.toThrow();
  });
});
