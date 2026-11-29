import type { Product } from '../order/order';
import { assessQuantity, type Catalogue } from './contract';
import { FRESH_FOR_MS } from './freshness';

/** Owner-controlled daily specials. Plain text only: no prices, percentages or discounts,
 * because the shop has not verified any offer. Mirrors firebase/firestore.rules exactly. */
export const MAX_SPECIALS = 3;
export const MAX_HEADLINE = 60;
export interface Special { productId: string; headline: string; enabled: boolean }
export interface Campaigns { revision: number; operationId: string | null; specials: Special[] }
export const NO_CAMPAIGNS: Campaigns = { revision: 0, operationId: null, specials: [] };

const KEYS = ['enabled', 'headline', 'productId'];
const fail = (reason: string): never => { throw Error('Invalid campaign: ' + reason); };
function plain(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return fail('shape');
  return value as Record<string, unknown>;
}
function special(value: unknown, known: ReadonlySet<string>): Special {
  const raw = plain(value);
  const own = Reflect.ownKeys(raw);
  if (own.length !== KEYS.length || !KEYS.every(key => Object.hasOwn(raw, key))) return fail('fields');
  const { productId, enabled } = raw;
  const original = typeof raw.headline === 'string' ? raw.headline : fail('headline');
  // Check the raw boundary before normalization: trimming must not conceal
  // forbidden controls or allow an overlong stored value to pass validation.
  if (original.length > MAX_HEADLINE) return fail('headline length');
  if (/[%₹\u0000-\u001f\u007f]/.test(original)) return fail('headline text');
  const headline = original.trim();
  if (typeof productId !== 'string' || !known.has(productId)) return fail('product');
  if (typeof enabled !== 'boolean') return fail('enabled');
  if (!headline) return fail('headline length');
  return { productId, headline, enabled };
}
export function normalizeSpecials(value: unknown, products: readonly Pick<Product, 'id'>[]): Special[] {
  if (!Array.isArray(value) || value.length > MAX_SPECIALS) return fail('specials');
  const known = new Set(products.map(p => p.id));
  const specials = value.map(item => special(item, known));
  if (new Set(specials.map(s => s.productId)).size !== specials.length) return fail('duplicate product');
  return specials;
}
export function sameSpecials(a: readonly Special[], b: readonly Special[]): boolean {
  return a.length === b.length && a.every((s, i) => s.productId === b[i].productId && s.headline === b[i].headline && s.enabled === b[i].enabled);
}
/** Parses the non-timestamp fields of a stored document; callers validate timestamps. */
export function parseCampaigns(value: unknown, products: readonly Pick<Product, 'id'>[]): Campaigns {
  const raw = plain(value);
  const keys = ['operationId', 'revision', 'schemaVersion', 'specials'];
  if (Reflect.ownKeys(raw).length !== keys.length || !keys.every(key => Object.hasOwn(raw, key))) return fail('document fields');
  if (raw.schemaVersion !== 1) return fail('schema version');
  if (!Number.isSafeInteger(raw.revision) || (raw.revision as number) < 1) return fail('revision');
  if (typeof raw.operationId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(raw.operationId)) return fail('operation id');
  return { revision: raw.revision as number, operationId: raw.operationId, specials: normalizeSpecials(raw.specials, products) };
}

/** Promotions follow the same minimum-request policy as the counter. */
export function eligibleSpecials(specials: readonly Special[], catalogue: Catalogue | null, products: readonly Product[]): Special[] {
  if (!catalogue?.acceptingRequests) return [];
  const indexed = new Map(products.map(product => [product.id, product]));
  return specials.filter(special => {
    const product = indexed.get(special.productId);
    return special.enabled && !!product && assessQuantity(catalogue, product, product.step).kind === 'requestable';
  });
}

/** Bounded, event-driven reads; never expose a stale promotion as current. */
export class CampaignSession {
  private value: { specials: Special[]; fetchedAt: number } | null = null;
  private inflight: Promise<void> | null = null;
  constructor(private readonly read: () => Promise<Campaigns>, private readonly now: () => number = Date.now) {}
  needsRefresh(): boolean {
    if (!this.value) return true;
    const age = this.now() - this.value.fetchedAt;
    return age < 0 || age >= FRESH_FOR_MS;
  }
  current(): Special[] { return this.needsRefresh() ? [] : this.value?.specials ?? []; }
  refresh(): Promise<void> {
    if (this.inflight) return this.inflight;
    this.value = null;
    const task = Promise.resolve().then(() => this.read()).then(
      result => { this.value = { specials: result.specials, fetchedAt: this.now() }; },
      () => { this.value = null; },
    ).finally(() => { this.inflight = null; });
    this.inflight = task;
    return task;
  }
}
