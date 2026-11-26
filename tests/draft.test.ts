import { describe, expect, it } from 'vitest';
import { products } from '../src/data/products';
import { exportBackup, parseBackup } from '../src/lib/catalogue/backup';
import { countChanges, paiseToRupees, rebase, rupeesToPaise } from '../src/lib/catalogue/draft';
import { defaultCatalogue, type Catalogue } from '../src/lib/catalogue/schema';

const base = () => defaultCatalogue(products, 1000);
const edit = (c: Catalogue, f: (c: Catalogue) => void) => { const x = structuredClone(c); f(x); return x; };

describe('rupees and paise', () => {
  it('parses whole and fractional rupees exactly', () => {
    expect(rupeesToPaise('850')).toBe(85000);
    expect(rupeesToPaise('850.5')).toBe(85050);
    expect(rupeesToPaise('0.07')).toBe(7);
    expect(rupeesToPaise(' ')).toBeNull();
  });
  it('rejects zero, negatives, exponents and extra decimals', () => {
    for (const t of ['0', '-5', '1e3', '12.345', 'abc', '1,000', '9999999']) expect(rupeesToPaise(t)).toBeUndefined();
  });
  it('round-trips for display', () => {
    expect(paiseToRupees(85050)).toBe('850.5');
    expect(paiseToRupees(null)).toBe('');
  });
});

describe('rebase after a conflict', () => {
  const old = base();
  it('keeps my edits, takes their others, and flags overlap', () => {
    const mine = edit(old, (c) => { c.offers.paya.availability = 'sold_out'; c.offers.liver.stockQty = 500; });
    const theirs = edit(old, (c) => { c.revision = 2; c.offers.paya.availability = 'available'; c.offers.head.enabled = false; });
    const r = rebase(old, theirs, mine);
    expect(r.draft.offers.paya.availability).toBe('sold_out');
    expect(r.draft.offers.liver.stockQty).toBe(500);
    expect(r.draft.offers.head.enabled).toBe(false);
    expect(r.draft.revision).toBe(2);
    expect(r.overlap).toEqual(['paya']);
    expect(r.remote.sort()).toEqual(['head', 'paya']);
  });
  it('keeps my shop-wide switches only if I changed them', () => {
    const mine = edit(old, (c) => { c.priceDisplay = 'show'; });
    const theirs = edit(old, (c) => { c.revision = 2; c.acceptingRequests = false; });
    const r = rebase(old, theirs, mine);
    expect(r.draft.priceDisplay).toBe('show');
    expect(r.draft.acceptingRequests).toBe(false);
  });
  it('counts product and shop-wide changes', () => {
    expect(countChanges(old, edit(old, (c) => { c.offers.paya.enabled = false; c.acceptingRequests = false; }))).toBe(2);
  });
});

describe('backup', () => {
  const cur = base();
  it('round-trips through export and parse', () => {
    const edited = edit(cur, (c) => { c.offers['mutton-bone'].pricePaise = 85000; c.offers['mutton-bone'].priceMode = 'show'; c.priceDisplay = 'show'; });
    const r = parseBackup(exportBackup(edited), products, cur);
    expect('draft' in r && r.draft.offers['mutton-bone'].pricePaise).toBe(85000);
    expect('draft' in r && r.draft.priceDisplay).toBe('show');
  });
  it('rejects non-JSON, foreign files, missing products and invalid values', () => {
    expect(parseBackup('nope', products, cur)).toHaveProperty('error');
    expect(parseBackup('{"format":"x"}', products, cur)).toHaveProperty('error');
    const f = JSON.parse(exportBackup(cur));
    delete f.offers.paya;
    expect(parseBackup(JSON.stringify(f), products, cur)).toHaveProperty('error');
    const g = JSON.parse(exportBackup(cur));
    g.offers.paya.pricePaise = -1;
    expect(parseBackup(JSON.stringify(g), products, cur)).toHaveProperty('error');
    const h = JSON.parse(exportBackup(cur));
    h.offers.paya.maxQty = 9999;
    expect(parseBackup(JSON.stringify(h), products, cur)).toHaveProperty('error');
  });
});
