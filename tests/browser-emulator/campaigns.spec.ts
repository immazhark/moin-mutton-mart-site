import {test,expect} from '@playwright/test';
import {initializeTestEnvironment,type RulesTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,setDoc,Timestamp} from 'firebase/firestore';
import {readFileSync} from 'node:fs';
import {products} from '../../src/data/products';

if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8088')throw Error('Refusing non-local Firestore');
let env:RulesTestEnvironment;
const stamp=new Timestamp(1,0);
async function seed(opts:{soldOut?:string[];unlisted?:string[];specials:unknown[]|null}){
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    await setDoc(doc(db,'public','catalogue'),{
      schemaVersion:1,revision:1,operationId:'qa-c',updatedAt:stamp,acceptingRequests:true,showPrices:true,
      offers:Object.fromEntries(products.map(p=>[p.id,{enabled:!(opts.unlisted??[]).includes(p.id),pricePaise:100000,priceVisibility:'inherit',availability:(opts.soldOut??[]).includes(p.id)?'sold_out':'available',stockQuantity:null,priceUpdatedAt:stamp,availabilityUpdatedAt:stamp}]))
    });
    if(opts.specials)await setDoc(doc(db,'public','campaigns'),{schemaVersion:1,revision:1,operationId:'qa-s',updatedAt:stamp,specials:opts.specials});
  });
}
const special=(productId:string,headline:string,enabled=true)=>({productId,headline,enabled});
test.beforeAll(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-moin-security',firestore:{host:'127.0.0.1',port:8088,rules:readFileSync(new URL('../../firebase/firestore.rules',import.meta.url),'utf8')}});
});
test.beforeEach(async()=>{await env.clearFirestore();});
test.afterAll(async()=>{await env?.cleanup();});

test('daily specials show only enabled, listed and available cuts, as plain text, and open the cut',async({page})=>{
  await seed({soldOut:['leg'],unlisted:['liver'],specials:[
    special('mutton-bone','Fresh mutton with bone <b>today</b>'),
    special('boneless','Boneless, switched off',false),
    special('leg','Sold out leg'),
  ]});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const box=page.getByRole('region',{name:'Today’s special'});
  await expect(box).toBeVisible();
  await expect(box.getByRole('button')).toHaveCount(1);
  await expect(box).toContainText('Fresh mutton with bone <b>today</b>');
  await expect(box.locator('b')).toHaveCount(0);
  await expect(box).not.toContainText('switched off');
  await expect(box).not.toContainText('Sold out leg');
  await box.getByRole('button').click();
  await expect(page.getByRole('dialog',{name:'Mutton with bone'})).toBeVisible();
});

test('no special is shown without a campaigns document, and none for an unlisted cut',async({page})=>{
  await seed({specials:null});
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'Today’s special'})).toHaveCount(0);
  await seed({unlisted:['mutton-bone'],specials:[special('mutton-bone','Unlisted cut')]});
  await page.reload();
  await expect(page.getByRole('region',{name:'Today’s special'})).toHaveCount(0);
});

test('expiry of a focused special restores keyboard focus to its visible cut or search',async({page})=>{
  await seed({specials:[special('mutton-bone','Fresh mutton today')]});
  await page.clock.install();
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const box=page.getByRole('region',{name:'Today’s special'});
  const promotion=box.getByRole('button');
  const cut=page.getByRole('button',{name:'View Mutton with bone — Concept illustration',exact:true});
  await expect(promotion).toBeVisible();
  await promotion.focus();
  await expect(promotion).toBeFocused();
  await page.clock.fastForward(61000);
  await expect(box).toBeHidden();
  await expect(cut).toBeFocused();
  // Repeat with the underlying cut filtered out: a hidden control cannot own focus.
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await expect(promotion).toBeVisible();
  await page.getByRole('group',{name:'Categories'}).getByRole('button',{name:/^Chicken\b/}).click();
  await expect(cut).toBeHidden();
  await promotion.focus();
  await expect(promotion).toBeFocused();
  await page.clock.fastForward(61000);
  await expect(box).toBeHidden();
  await expect(page.getByRole('searchbox',{name:'Search the range'})).toBeFocused();
});
