import type { Product } from '../order/order';
import { changedProducts, offerProblems, type Catalogue } from './schema';

/** "850" -> 85000, "850.5" -> 85050, "" -> null (unknown). Anything else is undefined (invalid input). */
export function rupeesToPaise(text: string): number | null | undefined {
  const t = text.trim();
  if (t === '') return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return undefined;
  const paise = Math.round(Number(t) * 100);
  return paise > 0 ? paise : undefined;
}

export const paiseToRupees = (paise: number | null): string => (paise === null ? '' : String(paise / 100));

/**
 * After a conflict: take the shop's current catalogue, but keep every product the owner had edited.
 * `overlap` lists products edited both here and elsewhere, so the owner reviews them before saving.
 */
export function rebase(oldBase: Catalogue, current: Catalogue, draft: Catalogue): { draft: Catalogue; overlap: string[]; remote: string[] } {
  const mine = new Set(changedProducts(oldBase, draft));
  const remote = changedProducts(oldBase, current);
  const offers = { ...current.offers };
  for (const id of mine) offers[id] = draft.offers[id];
  const accepting = draft.acceptingRequests !== oldBase.acceptingRequests ? draft.acceptingRequests : current.acceptingRequests;
  const display = draft.priceDisplay !== oldBase.priceDisplay ? draft.priceDisplay : current.priceDisplay;
  return {
    draft: { ...current, acceptingRequests: accepting, priceDisplay: display, offers },
    overlap: remote.filter((id) => mine.has(id)),
    remote,
  };
}

export const countChanges = (base: Catalogue, draft: Catalogue): number =>
  changedProducts(base, draft).length +
  Number(base.acceptingRequests !== draft.acceptingRequests) +
  Number(base.priceDisplay !== draft.priceDisplay);

export const draftProblems = (products: readonly Product[], draft: Catalogue): string[] =>
  products.flatMap((p) => offerProblems(p, draft.offers[p.id]).map((m) => `${p.name}: ${m}`));
