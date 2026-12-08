import { validateSelection, type Product, type Selection, type Unit } from './order';

export const STORAGE_KEY = 'moin-request-v2';
export const RETENTION_MS = 24 * 60 * 60 * 1000;
// Frozen v2 units: never derive these from mutable catalogue metadata.
export const legacyUnits:Readonly<Record<string,Unit>>=Object.freeze({'mutton-bone':'g',boneless:'g',leg:'piece',liver:'g','liver-set':'set',kidney:'piece',boti:'set',brain:'piece',head:'piece',paya:'set','live-chicken':'piece',skinless:'g',shoulder:'g',chops:'g',neck:'g',loin:'g',mince:'g','boneless-chicken':'g'});

export interface Draft {
  items: Selection[];
  /** When the basket was first started. Edits never move it, so retention is a fixed 24 h. */
  startedAt: number;
}

function exact(value:unknown,keys:readonly string[]):value is Record<string,unknown>{
  return typeof value==='object'&&value!==null&&!Array.isArray(value)&&
    Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
}

/** Only product ids, quantities and request units: no notes, prices or identity. */
export function encodeDraft(items: Selection[], startedAt: number, products:readonly Product[]): string {
  return JSON.stringify({
    version: 3,
    startedAt,
    items: items.map(item=>({productId:item.productId,quantity:item.quantity,unit:validateSelection(products,item).unit})),
  });
}

export function decodeDraft(raw: string | null, products: readonly Product[], now = Date.now()): Draft | null {
  try {
    if (!raw || raw.length > 10_000) return null;
    const v:unknown = JSON.parse(raw);
    if(!exact(v,['version','startedAt','items'])||!Number.isSafeInteger(now)||now<0)return null;
    if (
      (v.version !== 2 && v.version !== 3) ||
      typeof v.startedAt!=='number'||!Number.isSafeInteger(v.startedAt)||v.startedAt<0 ||
      v.startedAt > now ||
      now - v.startedAt > RETENTION_MS ||
      !Array.isArray(v.items) ||
      v.items.length === 0 ||
      v.items.length > products.length
    ) {
      return null;
    }
    const seen = new Set<string>();
    const items = v.items.map((i:unknown) => {
      if(!exact(i,v.version===2?['productId','quantity']:['productId','quantity','unit'])||typeof i.productId!=='string'||typeof i.quantity!=='number')throw Error('Invalid saved item');
      const s: Selection = { productId: i.productId, quantity: i.quantity, note: '' };
      const product=validateSelection(products,s);
      const storedUnit=v.version===2?(Object.hasOwn(legacyUnits,s.productId)?legacyUnits[s.productId]:undefined):i.unit;
      if(storedUnit!==product.unit)throw Error('Request unit changed');
      if (seen.has(s.productId)) throw new Error('Duplicate');
      seen.add(s.productId);
      return s;
    });
    return { items, startedAt: v.startedAt };
  } catch {
    return null;
  }
}
