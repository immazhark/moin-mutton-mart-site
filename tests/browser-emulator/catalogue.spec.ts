import {test,expect} from '@playwright/test';
import {measureCounter} from '../support/payload';
import {initializeTestEnvironment,type RulesTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,setDoc,Timestamp} from 'firebase/firestore';
import {readFileSync} from 'node:fs';
import {products} from '../../src/data/products';
import type {Availability} from '../../src/lib/catalogue/contract';

if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8088')throw Error('Refusing non-local Firestore');
let env:RulesTestEnvironment;
const stamp=new Timestamp(1,0);
async function seed(revision:number,rate:number,availability:Availability='available',stockQuantity:number|null=null){
  await env.withSecurityRulesDisabled(async context=>{
    await setDoc(doc(context.firestore(),'public','catalogue'),{
      schemaVersion:1,revision,operationId:'qa-'+revision,updatedAt:stamp,acceptingRequests:true,showPrices:true,
      offers:Object.fromEntries(products.map(p=>[p.id,{enabled:true,pricePaise:p.id==='mutton-bone'?rate:100000,priceVisibility:'inherit',availability:p.id==='mutton-bone'?availability:'available',stockQuantity:p.id==='mutton-bone'?stockQuantity:null,priceUpdatedAt:stamp,availabilityUpdatedAt:stamp}]))
    });
  });
}
test.beforeAll(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-moin-security',firestore:{host:'127.0.0.1',port:8088,rules:readFileSync(new URL('../../firebase/firestore.rules',import.meta.url),'utf8')}});
  await env.clearFirestore();
});
test.afterAll(async()=>{await env?.cleanup();});
test('configured catalogue reviews changed rates, preserves blocked stock through outage, and recovers',async({page})=>{
  // Browser cannot contact any external service; never send the WhatsApp message.
  const external:string[]=[];
  let offline=false;
  let publicReads=0;
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1'&&url.port==='8088'){
      expect(route.request().method()).toBe('GET');
      const docs='/v1/projects/demo-moin-security/databases/(default)/documents/public/';
      expect([docs+'catalogue',docs+'campaigns']).toContain(url.pathname);
      if(url.pathname.endsWith('/catalogue'))publicReads++;
      expect(route.request().headers().authorization).toBeUndefined();
      if(offline)return route.abort();
      return route.continue();
    }
    if(url.hostname==='127.0.0.1'&&url.port==='4322')return route.continue();
    external.push(url.origin);return route.abort();
  });
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(Error('Synthetic clipboard denial'))}}));
  await seed(1,100000);
  await page.setViewportSize({width:360,height:844});
  await page.goto('/');
  await expect(page.getByText('Current rates and stock · subject to confirmation')).toBeVisible({timeout:15000});
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog');
  await sheet.getByRole('button',{name:'Delivery Ask the shop if it can deliver to you',exact:true}).click();
  await sheet.getByLabel('Cut or preparation (optional)').fill('Medium curry pieces & తెలుగు');
  const check=sheet.getByRole('button',{name:'Check latest rates & availability'});
  const continueLink=sheet.getByRole('link',{name:'Continue on WhatsApp'});
  const fallback=sheet.getByRole('link',{name:'Continue as unpriced enquiry'});
  await seed(2,120000);
  await check.click();
  await expect(sheet.getByText('Please review the current rates and availability for: Mutton with bone.')).toBeVisible();
  await expect(sheet.getByText(/Estimated total:.*600/)).toBeVisible();
  await expect(continueLink).toHaveCount(0);
  await check.click();
  await expect(continueLink).toBeVisible();
  const href=await continueLink.getAttribute('href');
  expect(href).toBeTruthy();
  const url=new URL(href!);
  expect(url.pathname).toBe('/918143730054');
  const message=url.searchParams.get('text')??'';
  expect(message).toContain('Quantity: 500 g');
  expect(message).toContain('Cut: Medium curry pieces & తెలుగు');
  expect(message).toContain('Delivery chahiye');
  expect(message).toMatch(/Andaza:.*600/);

  await seed(3,120000,'sold_out');
  await sheet.getByLabel('Cut or preparation (optional)').fill('Thin slices');
  await sheet.getByRole('button',{name:'Copy request'}).click();
  await expect(sheet.getByRole('textbox',{name:'Request text'})).toBeVisible();
  await check.click();
  await expect(sheet.getByText('Some selections are not currently requestable.',{exact:false})).toBeVisible();
  await expect(continueLink).toHaveCount(0);
  await expect(sheet.getByRole('button',{name:'Copy request'})).toBeDisabled();
  await expect(sheet.getByRole('textbox',{name:'Request text'})).toHaveCount(0);
  await expect(sheet.getByRole('button',{name:'Increase Mutton with bone'})).toBeDisabled();
  offline=true;
  await check.click();
  await expect(sheet.getByText('Previously restricted selections could not be rechecked.',{exact:false})).toBeVisible();
  await expect(fallback).toHaveCount(0);
  await expect(sheet.getByRole('button',{name:'Copy request'})).toBeDisabled();

  await seed(4,120000);
  offline=false;
  await check.click();
  await expect(sheet.getByText('Please review the current rates and availability for: Mutton with bone.')).toBeVisible();
  await check.click();
  await expect(continueLink).toBeVisible();

  await sheet.getByLabel('Cut or preparation (optional)').fill('Curry pieces');
  offline=true;
  await check.click();
  await expect(fallback).toBeVisible();
  const unpriced=new URL((await fallback.getAttribute('href'))!).searchParams.get('text')??'';
  expect(unpriced).not.toContain('Andaza:');
  expect(unpriced).toContain('Rate aur total confirm kar dijiye.');
  expect(publicReads).toBeGreaterThanOrEqual(6);
  expect(external).toEqual([]);
  // Real REST boundary (no auth headers): known GET is permitted, listing and membership are not.
  const base='http://127.0.0.1:8088/v1/projects/demo-moin-security/databases/(default)/documents';
  expect((await page.request.get(base+'/public/catalogue')).ok()).toBe(true);
  expect((await page.request.get(base+'/public')).status()).toBe(403);
  expect((await page.request.get(base+'/admins/owner')).status()).toBe(403);
});

test('configured cold customer stays under the hard static payload budget',async({page})=>{
  await seed(1,100000);
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1'&&['4322','8088'].includes(url.port))return route.continue();
    return route.abort();
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByText('Current rates and stock · subject to confirmation')).toBeVisible({timeout:15000});
  await page.waitForLoadState('networkidle');
  await measureCounter(page);
});


test('live stock shrink preserves valid detail focus and safely handles sold-out cuts',async({page})=>{
  const external:string[]=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1'&&['4322','8088'].includes(url.port))return route.continue();
    external.push(url.origin);return route.abort();
  });
  await seed(1,100000,'available',2000);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByText('Current rates and stock · subject to confirmation')).toBeVisible({timeout:15000});
  const trigger=page.getByRole('button',{name:'View Mutton with bone — Concept illustration',exact:true});
  await trigger.click();
  const detail=page.getByRole('dialog',{name:'Mutton with bone'});
  const quantity=detail.getByRole('button',{name:'2 kg',exact:true});
  await quantity.click();
  await expect(quantity).toBeFocused();
  const refresh=()=>page.evaluate(()=>{
    const previousNow=Date.now.bind(Date);
    Date.now=()=>previousNow()+61000;
    window.dispatchEvent(new Event('online'));
  });
  await seed(2,100000,'available',1000);
  await refresh();
  await expect(quantity).toHaveCount(0);
  const valid=detail.getByRole('button',{name:'1 kg',exact:true});
  await expect(valid).toBeFocused();
  await expect(valid).toHaveAttribute('aria-pressed','true');
  await expect(detail.getByRole('button',{name:'Add 1 kg to basket'})).toBeEnabled();
  await seed(3,100000,'sold_out',0);
  await refresh();
  await expect(detail.getByRole('button',{name:'No quantity available'})).toBeDisabled();
  await expect(detail.getByRole('button',{name:'Close cut details'})).toBeFocused();
  await expect(detail.getByRole('status')).toHaveText('Sold out');
  await expect(detail.getByRole('group',{name:'Choose quantity'})).toHaveCount(0);
  await expect(detail.getByText('This cut cannot be added right now. Browse other cuts or call the shop.')).toBeVisible();
  console.log('DETAIL_SOLD_OUT_QA_SCREENSHOT '+(await page.screenshot({type:'jpeg',quality:75})).toString('base64'));
  await seed(4,100000,'available',1500);
  await refresh();
  await expect(detail.getByRole('status')).toHaveText('Available');
  await expect(detail.getByRole('group',{name:'Choose quantity'}).getByRole('button')).toHaveText(['500 g','1 kg','1.5 kg']);
  await expect(detail.getByText('This cut cannot be added right now. Browse other cuts or call the shop.')).toBeHidden();
  await expect(detail.getByRole('button',{name:'Add 500 g to basket'})).toBeEnabled();
  await expect(detail.getByRole('button',{name:'Close cut details'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(detail).not.toBeVisible();
  await expect(trigger).toBeFocused();
  expect(external).toEqual([]);
});
