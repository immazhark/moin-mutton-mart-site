import type { Product } from '../order/order';
import { offerProblems, type Catalogue } from './schema';

const FORMAT = 'moin-catalogue-backup';

/** Manual private backup: only the catalogue values, nothing about admins or accounts. */
export function exportBackup(c: Catalogue, now = Date.now()): string {
  return JSON.stringify({ format: FORMAT, version: 1, exportedAt: now, acceptingRequests: c.acceptingRequests, priceDisplay: c.priceDisplay, offers: c.offers }, null, 2);
}

/** Validates a backup against the trusted product list. Returns a draft to be saved through the normal audited save. */
export function parseBackup(text: string, products: readonly Product[], current: Catalogue): { draft: Catalogue } | { error: string } {
  let x: any;
  try { x = JSON.parse(text); } catch { return { error: 'This file is not valid JSON.' }; }
  if (x?.format !== FORMAT || x.version !== 1) return { error: 'This is not a Moin Mutton Mart backup file.' };
  if (typeof x.acceptingRequests !== 'boolean' || (x.priceDisplay !== 'show' && x.priceDisplay !== 'ask')) return { error: 'The backup settings are invalid.' };
  const offers = x.offers;
  if (typeof offers !== 'object' || offers === null || Object.keys(offers).length !== products.length) return { error: 'The backup does not match the current product list.' };
  const out: Catalogue['offers'] = {};
  for (const p of products) {
    if (!(p.id in offers)) return { error: `The backup is missing ${p.name}.` };
    // Timestamps are server-managed; keep the live ones so only real value changes count as edits.
    const o = { ...offers[p.id], priceUpdatedAt: current.offers[p.id].priceUpdatedAt, availabilityUpdatedAt: current.offers[p.id].availabilityUpdatedAt };
    const problems = offerProblems(p, o);
    if (problems.length) return { error: `${p.name} in the backup is invalid (${problems[0]}).` };
    out[p.id] = o;
  }
  return { draft: { ...current, acceptingRequests: x.acceptingRequests, priceDisplay: x.priceDisplay, offers: out } };
}
