import { describe, expect, it } from 'vitest';
import { products } from '../src/data/products';
import { MAX_HEADLINE, MAX_SPECIALS, normalizeSpecials, parseCampaigns, sameSpecials } from '../src/lib/catalogue/campaigns';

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
