import type { Product, Unit } from '../lib/order/order';

// Quantity steps are proposed request preferences; the owner must approve them before launch.
// `cuts` stays empty until the shop supplies approved cut names. `pricingBasis` stays null
// until the shop confirms how each product is charged (including chicken weight basis).
const row = (
  id: string,
  name: string,
  category: string,
  unit: Unit,
  step: number,
  max: number,
  setContents?: string,
  localName?: string,
): Product => ({ id, name, category, unit, step, max, pricingBasis: null, ...(setContents ? { setContents } : {}), ...(localName ? {localName}: {}) });

// Daily chicken rates are intentionally unpriced until separately confirmed.
const dailyAsk=(product:Product):Product=>({...product,pricingBasis:null,allowUnconfirmedAsk:true});

export const categories = ['All', 'Mutton', 'Chicken', 'Speciality cuts'] as const;

export const products: Product[] = [
  row('mutton-bone', 'Mutton with bone', 'Mutton', 'g', 500, 10000),
  row('boneless', 'Boneless mutton', 'Mutton', 'g', 500, 10000, undefined, 'Baghair Haddi'),
  row('leg', 'Mutton leg piece', 'Mutton', 'piece', 1, 10, undefined, 'Raan'),
  row('liver', 'Liver only', 'Speciality cuts', 'g', 250, 2000, undefined, 'Kaleji'),
  row('liver-set', 'Liver set', 'Speciality cuts', 'set', 1, 10),
  // Minimum confirmed; existing increments/max remain provisional request preferences.
  {...row('kidney', 'Kidney', 'Speciality cuts', 'piece', 1, 20), minimum: 2},
  row('boti', 'Boti set', 'Speciality cuts', 'set', 1, 10),
  row('brain', 'Brain', 'Speciality cuts', 'piece', 1, 10),
  row('head', 'Head', 'Speciality cuts', 'piece', 1, 5),
  row('paya', 'Paya', 'Speciality cuts', 'set', 1, 10, '4 pieces'),
  dailyAsk(row('live-chicken', 'Live chicken', 'Chicken', 'piece', 1, 10)),
  dailyAsk(row('skinless', 'Skinless chicken', 'Chicken', 'g', 500, 10000)),
  dailyAsk(row('desi', 'Desi chicken', 'Chicken', 'piece', 1, 10)),
];

// Search vocabulary only: no new products, preparation or pricing claims.
// Keep stable product IDs, charging units and WhatsApp names unchanged.
const aliases:Readonly<Record<string,readonly string[]>>={
  'mutton-bone':['bone-in mutton','bone in mutton'],
  'liver':['kaleji'],
  'liver-set':['kaleji set'],
  'kidney':['gurda'],
  'brain':['bheja'],
  'paya':['trotters'],
  'desi':['desi murgi','country chicken'],
};
export const normalizeSearch=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const searchIndex=new Map(products.map(p=>[p.id,[p.name,p.localName??'',...(aliases[p.id]??[])].map(normalizeSearch).join(' ')]));
export function productSearch(query:string):ReadonlySet<string>{
  const normalized=normalizeSearch(query);
  const terms=normalized.split(' ').filter(Boolean);
  // Punctuation-only queries are not an invented product match.
  if(query.trim()&&!terms.length)return new Set();
  return new Set(products.filter(p=>terms.every(term=>searchIndex.get(p.id)?.includes(term))).map(p=>p.id));
}
