import type { Product, Unit } from '../lib/order/order';

// Leg's 500 g step and kidney's minimum are confirmed. Other request steps and
// technical caps remain provisional; no cap here is a statement of current stock.
// Stable charging units contain no prices. Kidney is per piece (owner, 8 December 2026: 35 rupees a piece, 70 a pair).
// Chicken (owner, 9 December 2026): every rate is per kg, live chicken is ordered by the bird, and the owner updates the daily rate in the console.
const confirmedChargingBasis:Readonly<Partial<Record<string,NonNullable<Product['pricingBasis']>>>>={
  'mutton-bone':'kg',boneless:'kg',leg:'kg',liver:'kg','liver-set':'set',
  boti:'set',brain:'piece',head:'piece',paya:'set',kidney:'piece',
  shoulder:'kg',chops:'kg',neck:'kg',loin:'kg',mince:'kg',
  'live-chicken':'kg',skinless:'kg','boneless-chicken':'kg',
};
const row = (
  id: string,
  name: string,
  category: string,
  unit: Unit,
  step: number,
  max: number,
  setContents?: string,
  localName?: string,
): Product => ({ id, name, category, unit, step, max, pricingBasis: confirmedChargingBasis[id] ?? null, ...(setContents ? { setContents } : {}), ...(localName ? {localName}: {}) });

export const categories = ['All', 'Mutton', 'Speciality cuts', 'Chicken'] as const;

export const products: Product[] = [
  row('mutton-bone', 'Mutton with bone', 'Mutton', 'g', 500, 10000),
  row('boneless', 'Boneless mutton', 'Mutton', 'g', 500, 10000, undefined, 'Baghair Haddi'),
  row('leg', 'Mutton leg piece', 'Mutton', 'g', 500, 10000, undefined, 'Raan'),
  row('shoulder', 'Mutton shoulder', 'Mutton', 'g', 500, 10000, undefined, 'Dasti'),
  row('chops', 'Mutton chops', 'Mutton', 'g', 500, 10000, undefined, 'Chanp'),
  row('neck', 'Mutton neck', 'Mutton', 'g', 500, 10000, undefined, 'Gardan'),
  row('loin', 'Mutton loin', 'Mutton', 'g', 500, 10000, undefined, 'Puth'),
  row('mince', 'Mutton mince', 'Mutton', 'g', 500, 10000, undefined, 'Keema'),
  row('liver', 'Liver only', 'Speciality cuts', 'g', 250, 2000, undefined, 'Kaleji'),
  // The second name line of a set says all it holds (owner, 30 December 2026). This photo shows liver and lungs only.
  row('liver-set', 'Liver set', 'Speciality cuts', 'set', 1, 10, undefined, 'Liver, heart, lungs and spleen'),
  // Any higher whole-number quantity may be requested, subject to availability.
  // One billion is a numeric safety cap, not a commercial or stock maximum.
  {...row('kidney', 'Kidney', 'Speciality cuts', 'piece', 1, 1_000_000_000), minimum: 2},
  // The second name line of this set says what it holds: these two and no other organ (owner, 30 December 2026).
  row('boti', 'Boti set', 'Speciality cuts', 'set', 1, 10, undefined, 'Stomach and intestines'),
  row('brain', 'Brain', 'Speciality cuts', 'piece', 1, 10),
  row('head', 'Head', 'Speciality cuts', 'piece', 1, 5),
  row('paya', 'Paya', 'Speciality cuts', 'set', 1, 10, '4 pieces'),
  row('live-chicken', 'Live chicken', 'Chicken', 'piece', 1, 10),
  row('skinless', 'Skinless chicken', 'Chicken', 'g', 500, 10000),
  row('boneless-chicken', 'Boneless chicken', 'Chicken', 'g', 500, 10000),
];

// Search vocabulary only: no new products, preparation or pricing claims.
// Keep stable product IDs, charging units and WhatsApp names unchanged.
const aliases:Readonly<Record<string,readonly string[]>>={
  'mutton-bone':['bone-in mutton','bone in mutton'],
  'liver':['kaleji'],
  'liver-set':['kaleji set','dil','phephda','phepse','tilli'],
  'neck':['garden'],
  'head':['siri'],
  'kidney':['gurda'],
  'brain':['bheja','maghaz'],
  'paya':['trotters'],
  'boti':['tripe'],
  'mince':['kheema','minced mutton'],
};
export const normalizeSearch=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const searchIndex=new Map(products.map(p=>[p.id,[p.name,p.localName??'',...(aliases[p.id]??[])].map(normalizeSearch).join(' ')]));
export function productSearch(query:string):ReadonlySet<string>{
  const normalized=normalizeSearch(query);
  const terms=normalized.split(' ').filter(Boolean);
  // Punctuation-only queries are not an invented product match.
  if(query.trim()&&!terms.length)return new Set();
  // The mutton is sheep (owner, 30 December 2026): the whole word finds every mutton and speciality cut.
  return new Set(products.filter(p=>terms.every(term=>term==='sheep'&&p.category!=='Chicken'||searchIndex.get(p.id)?.includes(term))).map(p=>p.id));
}
