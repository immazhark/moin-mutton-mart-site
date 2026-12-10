import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {products} from '../src/data/products';
import {parseCatalogue,publicationProblems,assessQuantity} from '../src/lib/catalogue/contract';
import {editableDraft,planPublication} from '../src/lib/catalogue/publication';
import {minimumQuantity} from '../src/lib/order/order';
import {validatePublicConfig} from '../src/lib/catalogue/public-config';

const read=()=>JSON.parse(readFileSync(new URL('../docs/release/catalogue-review.json',import.meta.url),'utf8'));

describe('offline owner rate-board review',()=>{
  it('contains every existing product exactly once and matches current request and charging units',()=>{
    const raw=read();
    expect(raw.status).toBe('review-only-not-authorized-for-upload');
    expect(raw.rateBoardDate).toBe('2026-12-08');
    expect(raw.requestUnits).toEqual(Object.fromEntries(products.map(p=>[p.id,p.unit])));
    expect(raw.chargingBases).toEqual(Object.fromEntries(products.map(p=>[p.id,p.pricingBasis])));
    expect(parseCatalogue(raw.catalogue,products)).toEqual(raw.catalogue);
  });
  it('uses only confirmed dated board rates in integer paise and never derives a rate',()=>{
    const c=parseCatalogue(read().catalogue,products);
    expect(Object.fromEntries(Object.entries(c.offers).map(([id,o])=>[id,o.pricePaise]))).toEqual({
      'mutton-bone':100000,boneless:120000,leg:110000,liver:62000,'liver-set':22000,
      kidney:3500,shoulder:110000,chops:100000,neck:100000,loin:100000,mince:120000,boti:22000,brain:13000,head:22000,paya:28000,
      'live-chicken':null,skinless:null,'boneless-chicken':null
    });
  });
  it('keeps the snapshot closed, unverified, unpriced to customers and without inferred stock',()=>{
    const c=parseCatalogue(read().catalogue,products);
    expect(c.acceptingRequests).toBe(false);
    expect(c.showPrices).toBe(false);
    expect(c.revision).toBe(1);
    expect(c.updatedAt).toBe(0);
    expect(c.operationId).toBe('offline-review-only');
    for(const p of products){
      const o=c.offers[p.id];
      expect(o.enabled).toBe(false);
      expect(o.availability).toBe('ask');
      expect(o.stockQuantity).toBeNull();
      expect(o.priceVisibility).toBe('ask');
      expect(o.priceUpdatedAt).toBe(0);
      expect(o.availabilityUpdatedAt).toBe(0);
      expect(assessQuantity(c,p,minimumQuantity(p))).toEqual({kind:'blocked',reason:'closed'});
    }
  });
  it('has no publication blockers: kidney is per piece and the daily chicken stays ask-only',()=>{
    const c=parseCatalogue(read().catalogue,products);
    expect(publicationProblems(c,products)).toEqual([]);
    expect(planPublication(c,{expectedRevision:1,operationId:'review-attempt',draft:{...editableDraft(c),acceptingRequests:true}},'offline-test-actor',null,products).kind).toBe('write');
  });
});

describe('offline configuration preflight contract',()=>{
  it('documents the exact public variables and rejects blank and cross-environment configuration',()=>{
    const template=readFileSync(new URL('../.env.example',import.meta.url),'utf8');
    expect(template.split(/\r?\n/).filter(line=>line.startsWith('PUBLIC_'))).toEqual([
      'PUBLIC_FIREBASE_API_KEY=','PUBLIC_FIREBASE_AUTH_DOMAIN=','PUBLIC_FIREBASE_PROJECT_ID=',
      'PUBLIC_FIREBASE_APP_ID=','PUBLIC_FIREBASE_ALLOWED_HOST='
    ]);
    const fixture={apiKey:'fixture',authDomain:'moin-mutton-mart.firebaseapp.com',projectId:'moin-mutton-mart',appId:'fixture',allowedHost:'moinmuttonmart.in'};
    expect(validatePublicConfig({},fixture.allowedHost)).toBeNull();
    expect(validatePublicConfig(fixture,'moin-mutton-mart-site.pages.dev')).toBeNull();
    expect(validatePublicConfig({...fixture,allowedHost:'preview.pages.dev'},'preview.pages.dev')).toBeNull();
    expect(validatePublicConfig(fixture,fixture.allowedHost)).toEqual(fixture);
  });
});
