import type { Product, Selection } from '../order/order';
import { formatQuantity } from '../order/order';
import { canAdd, requestableMax, type Catalogue } from './schema';

/** A live check is trusted for this long; the request link needs a check at most this old. */
export const FRESH_MS = 60_000;

export interface Limits { min: number; step: number; max: number }

/** Quantity options for a product: the shop's live offer when known, else the proposed defaults. */
export function limitsFor(p: Product, c: Catalogue | null): Limits {
  const o = c?.offers[p.id];
  return o ? { min: o.minQty, step: o.stepQty, max: requestableMax(p, o) } : { min: p.step, step: p.step, max: p.max };
}

export type ProductState = 'open' | 'sold_out' | 'closed' | 'hidden';

export function productState(c: Catalogue | null, p: Product): ProductState {
  if (!c) return 'open';
  const o = c.offers[p.id];
  if (!o.enabled) return 'hidden';
  if (!c.acceptingRequests) return 'closed';
  return canAdd(c, p) ? 'open' : 'sold_out';
}

export interface Reconciled {
  items: Selection[];
  /** Plain-language changes the customer must accept before the request link is offered. */
  notes: string[];
  /** The shop is not taking requests at all. */
  blocked: boolean;
}

/** Brings an existing basket in line with the live catalogue without ever raising a quantity above what was asked. */
export function reconcile(products: readonly Product[], items: Selection[], c: Catalogue | null): Reconciled {
  if (!c) return { items, notes: [], blocked: false };
  if (!c.acceptingRequests) return { items, notes: [], blocked: true };
  const notes: string[] = [];
  const out: Selection[] = [];
  for (const s of items) {
    const p = products.find((x) => x.id === s.productId)!;
    if (productState(c, p) !== 'open') {
      notes.push(`${p.name} is not available right now and will be removed.`);
      continue;
    }
    const { min, step, max } = limitsFor(p, c);
    let q = s.quantity;
    if (q > max) q = max;
    q = Math.max(min, Math.floor(q / step) * step);
    if (q !== s.quantity) notes.push(`${p.name} changes from ${formatQuantity(p, s.quantity)} to ${formatQuantity(p, q)}.`);
    out.push(q === s.quantity ? s : { ...s, quantity: q });
  }
  return { items: out, notes, blocked: false };
}
