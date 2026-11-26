import type { Product } from '../order/order';

/**
 * Published catalogue contract (Firestore document public/catalogue).
 * Three separate concepts per product, never merged:
 *   availability  - may the customer ask for it (available / sold_out / ask the shop)
 *   quantity options - min / step / max the shop is willing to take per request
 *   stockQty      - OPTIONAL manually maintained stock (grams for weighted goods, else count).
 *                   null = untracked, 0 = none. Not a reservation; nothing decrements it.
 * Timestamps are epoch milliseconds here; the Firestore boundary converts them.
 */
export type Availability = 'available' | 'sold_out' | 'ask';
export type PriceMode = 'inherit' | 'show' | 'ask';
export type PriceDisplay = 'show' | 'ask';

export interface Offer {
  enabled: boolean;
  priceMode: PriceMode;
  /** Integer paise per the product's pricing basis. Null = unknown, never zero. */
  pricePaise: number | null;
  availability: Availability;
  stockQty: number | null;
  minQty: number;
  stepQty: number;
  maxQty: number;
  priceUpdatedAt: number | null;
  availabilityUpdatedAt: number | null;
}

export interface Catalogue {
  schemaVersion: 1;
  revision: number;
  updatedAt: number;
  operationId: string;
  acceptingRequests: boolean;
  /** Shop-wide switch. 'ask' hides rates without deleting the saved ones. */
  priceDisplay: PriceDisplay;
  offers: Record<string, Offer>;
}

export const MAX_PRICE_PAISE = 10_000_000;
export const OPERATION_ID = /^[A-Za-z0-9_-]{8,64}$/;
export const AVAILABILITIES: readonly Availability[] = ['available', 'sold_out', 'ask'];
export const PRICE_MODES: readonly PriceMode[] = ['inherit', 'show', 'ask'];

/** Largest manual stock figure accepted for a product (1000 kg, or 10,000 counted items). */
export const stockLimit = (p: Product): number => (p.unit === 'g' ? 1_000_000 : 10_000);

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v);
const isTs = (v: unknown): v is number | null => v === null || isInt(v);

/** Returns a list of problems; empty means the offer is valid for this product. */
export function offerProblems(p: Product, o: unknown): string[] {
  const out: string[] = [];
  if (typeof o !== 'object' || o === null) return ['not an object'];
  const x = o as Record<string, unknown>;
  const keys = ['enabled', 'priceMode', 'pricePaise', 'availability', 'stockQty', 'minQty', 'stepQty', 'maxQty', 'priceUpdatedAt', 'availabilityUpdatedAt'];
  if (Object.keys(x).length !== keys.length || !keys.every((k) => k in x)) return ['unexpected or missing fields'];
  if (typeof x.enabled !== 'boolean') out.push('enabled');
  if (!PRICE_MODES.includes(x.priceMode as PriceMode)) out.push('priceMode');
  if (x.pricePaise !== null && !(isInt(x.pricePaise) && x.pricePaise > 0 && x.pricePaise <= MAX_PRICE_PAISE)) out.push('pricePaise');
  if (!AVAILABILITIES.includes(x.availability as Availability)) out.push('availability');
  if (x.stockQty !== null && !(isInt(x.stockQty) && x.stockQty >= 0 && x.stockQty <= stockLimit(p))) out.push('stockQty');
  if (!isInt(x.minQty) || !isInt(x.stepQty) || !isInt(x.maxQty)) return [...out, 'quantity options'];
  const { minQty: min, stepQty: step, maxQty: max } = x as { minQty: number; stepQty: number; maxQty: number };
  // Trusted product bounds: the shop may tighten, never exceed them or change the unit.
  if (step < p.step || step % p.step !== 0) out.push('stepQty');
  if (min < p.step || max > p.max || min > max) out.push('min/max');
  if (step > 0 && (min % step !== 0 || max % step !== 0)) out.push('min/max not on step');
  if (!isTs(x.priceUpdatedAt) || !isTs(x.availabilityUpdatedAt)) out.push('timestamps');
  return out;
}

export function catalogueProblems(products: readonly Product[], c: unknown): string[] {
  if (typeof c !== 'object' || c === null) return ['not an object'];
  const x = c as Record<string, unknown>;
  const out: string[] = [];
  const top = ['schemaVersion', 'revision', 'updatedAt', 'operationId', 'acceptingRequests', 'priceDisplay', 'offers'];
  if (Object.keys(x).length !== top.length || !top.every((k) => k in x)) return ['unexpected or missing fields'];
  if (x.schemaVersion !== 1) out.push('schemaVersion');
  if (!isInt(x.revision) || x.revision < 0) out.push('revision');
  if (!isInt(x.updatedAt)) out.push('updatedAt');
  if (typeof x.operationId !== 'string' || !OPERATION_ID.test(x.operationId)) out.push('operationId');
  if (typeof x.acceptingRequests !== 'boolean') out.push('acceptingRequests');
  if (x.priceDisplay !== 'show' && x.priceDisplay !== 'ask') out.push('priceDisplay');
  const offers = x.offers as Record<string, unknown> | null;
  if (typeof offers !== 'object' || offers === null) return [...out, 'offers'];
  const ids = Object.keys(offers);
  if (ids.length !== products.length || !products.every((p) => p.id in offers)) out.push('offers keys');
  else for (const p of products) for (const m of offerProblems(p, offers[p.id])) out.push(`${p.id}.${m}`);
  return out;
}

/** Product ids whose offer differs between two catalogues (drives "N changes" and conflict review). */
export function changedProducts(prev: Catalogue, next: Catalogue): string[] {
  return Object.keys(next.offers).filter((id) => JSON.stringify(prev.offers[id]) !== JSON.stringify(next.offers[id]));
}

export type PriceView = { kind: 'ask' } | { kind: 'show'; pricePaise: number };

/** A rate is shown only when the shop shows prices, the product has a rate AND a confirmed charging basis. */
export function priceView(c: Catalogue, p: Product): PriceView {
  const o = c.offers[p.id];
  const show = o.priceMode === 'inherit' ? c.priceDisplay === 'show' : o.priceMode === 'show';
  if (!show || o.pricePaise === null || p.pricingBasis === null) return { kind: 'ask' };
  return { kind: 'show', pricePaise: o.pricePaise };
}

/** Normal Add is blocked for hidden, sold-out or zero-stock items. 'ask' availability still allows an enquiry. */
export function canAdd(c: Catalogue, p: Product): boolean {
  const o = c.offers[p.id];
  return c.acceptingRequests && o.enabled && o.availability !== 'sold_out' && o.stockQty !== 0 && requestableMax(p, o) > 0;
}

/** Largest quantity a customer may request: the offer maximum, capped by tracked stock, on the step grid. */
export function requestableMax(_p: Product, o: Offer): number {
  const cap = o.stockQty === null ? o.maxQty : Math.min(o.maxQty, o.stockQty);
  const max = Math.floor(cap / o.stepQty) * o.stepQty;
  return max < o.minQty ? 0 : max;
}

/** Initial catalogue for seeding a new project: every product offered, nothing priced, availability "ask the shop". */
export function defaultCatalogue(products: readonly Product[], now: number): Catalogue {
  return {
    schemaVersion: 1, revision: 1, updatedAt: now, operationId: 'seed-00001', acceptingRequests: true, priceDisplay: 'ask',
    offers: Object.fromEntries(products.map((p) => [p.id, defaultOffer(p)])),
  };
}

/** Starting offer derived from the trusted product definition: nothing priced, everything asked. */
export function defaultOffer(p: Product): Offer {
  return {
    enabled: true, priceMode: 'inherit', pricePaise: null, availability: 'ask', stockQty: null,
    minQty: p.step, stepQty: p.step, maxQty: p.max, priceUpdatedAt: null, availabilityUpdatedAt: null,
  };
}
