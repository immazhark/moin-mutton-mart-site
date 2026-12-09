import {describe, expect, it} from 'vitest';
import {products} from '../src/data/products';
import {parsePrice, parseStock, encodeBackup, decodeBackup, buildDraft, formFromCatalogue} from '../src/lib/catalogue/owner-form';
import {parseCatalogue} from '../src/lib/catalogue/contract';

const current = () => parseCatalogue({schemaVersion:1, revision:1, updatedAt:100, operationId:'bootstrap', acceptingRequests:true, showPrices:true, offers:Object.fromEntries(products.map(p=>[p.id,{enabled:true,pricePaise:p.pricingBasis===null?null:100050,priceVisibility:p.pricingBasis===null?'ask':'inherit',availability:'available',stockQuantity:null,priceUpdatedAt:100,availabilityUpdatedAt:100}]))},products);
describe('owner form and backup',()=>{
  it('converts decimal rupees without floating point rounding or permissive coercion',()=>{
    expect(parsePrice('1000.50')).toBe(100050);
    expect(parsePrice('0.01')).toBe(1);
    expect(parsePrice('')).toBeNull();
    for(const invalid of ['0','-1','1e3','1.001','1,000','1.','100000.01',' 12 ','NaN']) expect(()=>parsePrice(invalid)).toThrow();
  });
  it('distinguishes blank unknown stock from zero, accepts integer units only',()=>{
    expect(parseStock('')).toBeNull();
    expect(parseStock('0')).toBe(0);
    expect(parseStock('500')).toBe(500);
    for(const invalid of ['-1','1.5','1e3','1000000001',' ']) expect(()=>parseStock(invalid)).toThrow();
  });
  it('preserves saved rates even when display is disabled',()=>{
    const form=formFromCatalogue(current());
    form.showPrices=false;
    expect(buildDraft(form,products).offers.paya.pricePaise).toBe(100050);
    form.offers.paya.price='';
    expect(()=>buildDraft(form,products)).toThrow();
    form.offers.paya.priceVisibility='ask';
    expect(buildDraft(form,products).offers.paya.pricePaise).toBeNull();
  });
  it('rejects priced ask-only drafts and imported backups, including hidden rates',()=>{
    const policy=products.map(p=>p.id==='live-chicken'?{...p,pricingBasis:null,allowUnconfirmedAsk:true as const}:p);
    const form=formFromCatalogue(current());
    const id='live-chicken';
    form.offers[id].price='1000';
    form.offers[id].priceVisibility='ask';
    expect(()=>buildDraft(form,policy)).toThrow(/leave rate blank/);
    // A backup from before daily-ask activation must now be rejected.
    const legacy=products.map(p=>({...p,pricingBasis:p.unit==='g'?'kg' as const:p.unit,allowUnconfirmedAsk:undefined}));
    const old=encodeBackup(buildDraft(form,legacy),legacy);
    expect(()=>decodeBackup(old,policy)).toThrow(/leave rate blank/);
    form.offers[id].price='';
    const draft=buildDraft(form,policy);
    expect(draft.offers[id]).toMatchObject({pricePaise:null,priceVisibility:'ask'});
    expect(decodeBackup(encodeBackup(draft,policy),policy)).toEqual(draft);
    form.offers[id].priceVisibility='show';
    expect(()=>buildDraft(form,policy)).toThrow();
  });
  it('round trips a private backup without operation IDs or timestamps',()=>{
    const draft=buildDraft(formFromCatalogue(current()),products);
    const encoded=encodeBackup(draft,products);
    expect(encoded).not.toContain('operationId');
    expect(encoded).not.toContain('actorUid');
    expect(decodeBackup(encoded,products)).toEqual(draft);
  });
  it('rejects oversized, malformed, injected and incomplete backups',()=>{
    const draft=buildDraft(formFromCatalogue(current()),products);
    const envelope=JSON.parse(encodeBackup(draft,products));
    for(const value of [{...envelope,uid:'private'},{...envelope,version:99},{...envelope,draft:{...draft,offers:{}}},{...envelope,draft:{...draft,offers:{...draft.offers,paya:{...draft.offers.paya,stockQuantity:-1}}}},{...envelope,draft:{...draft,offers:{...draft.offers,paya:{...draft.offers.paya,pricePaise:null}}}}]) expect(()=>decodeBackup(JSON.stringify(value),products)).toThrow();
    expect(()=>decodeBackup('x'.repeat(65537),products)).toThrow();
    expect(()=>decodeBackup('not json',products)).toThrow();
  });
});

it('rejects stock quantities from a backup whose request units changed',()=>{
  const legacy=products.map(p=>p.id==='leg'?{...p,unit:'piece' as const,step:1,pricingBasis:null}:p);
  const weighted=products.map(p=>p.id==='leg'?{...p,unit:'g' as const,step:500,pricingBasis:'kg' as const}:p);
  const form=formFromCatalogue(current());
  form.offers.leg.stock='2';
  form.offers.leg.price='';form.offers.leg.priceVisibility='ask';
  const draft=buildDraft(form,legacy);
  const old=JSON.stringify({format:'moin-catalogue-backup',version:1,draft});
  expect(()=>decodeBackup(old,weighted)).toThrow(/unit/i);
  expect(()=>decodeBackup(encodeBackup(draft,legacy),weighted)).toThrow(/unit/i);
  draft.offers.leg.stockQuantity=null;
  expect(decodeBackup(JSON.stringify({format:'moin-catalogue-backup',version:1,draft}),weighted).offers.leg.stockQuantity).toBeNull();
});

it('accepts the owner-confirmed per-piece kidney rate in a draft and its backup',()=>{
  const form=formFromCatalogue(current());
  form.offers.kidney.price='35';form.offers.kidney.priceVisibility='inherit';
  const draft=buildDraft(form,products);
  expect(draft.offers.kidney).toMatchObject({pricePaise:3500,priceVisibility:'inherit'});
  expect(decodeBackup(encodeBackup(draft,products),products).offers.kidney.pricePaise).toBe(3500);
});

it('rejects a product whose charging basis is unconfirmed, in a draft and its backup, without enabling publication',()=>{
  const locked=products.map(p=>p.id==='kidney'?{...p,pricingBasis:null}:p);
  const form=formFromCatalogue(current());
  const kidney=form.offers.kidney;
  for(const visibility of ['ask','show','inherit'] as const){
    kidney.price='350';kidney.priceVisibility=visibility;form.showPrices=false;
    expect(()=>buildDraft(form,locked)).toThrow(/kidney: leave rate blank/);
  }
  kidney.price='';kidney.priceVisibility='ask';
  const draft=buildDraft(form,locked);
  expect(draft.offers.kidney).toMatchObject({pricePaise:null,priceVisibility:'ask'});
  const envelope=JSON.parse(encodeBackup(draft,locked));
  envelope.draft.offers.kidney.pricePaise=35000;
  expect(()=>decodeBackup(JSON.stringify(envelope),locked)).toThrow(/kidney: leave rate blank/);
});
