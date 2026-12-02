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
      offers:Object.fromEntries(products.map(p=>[p.id,{enabled:true,pricePaise:(p.category==='Chicken'||p.id==='kidney')?null:p.id==='mutton-bone'?rate:100000,priceVisibility:(p.category==='Chicken'||p.id==='kidney')?'ask':'inherit',availability:p.id==='mutton-bone'?availability:'available',stockQuantity:p.id==='mutton-bone'?stockQuantity:null,priceUpdatedAt:stamp,availabilityUpdatedAt:stamp}]))
    });
  });
}
test.beforeAll(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-moin-security',firestore:{host:'127.0.0.1',port:8088,rules:readFileSync(new URL('../../firebase/firestore.rules',import.meta.url),'utf8')}});
  await env.clearFirestore();
});
test.afterAll(async()=>{await env?.cleanup();});
test('configured catalogue reviews changed rates, preserves blocked stock through outage, and recovers',async({page},testInfo)=>{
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
  await continueLink.scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('qa-reviewed-ready.png'),animations:'disabled'});
  // Preserve the real application handoff state without opening a popup or
  // contacting WhatsApp. The root click handler runs before document bubble.
  await page.evaluate(()=>document.addEventListener('click',event=>{
    if(event.target instanceof Element&&event.target.closest('a[data-action="handoff"]'))event.preventDefault();
  },{once:true}));
  await continueLink.click();
  await expect(sheet.locator('[data-role="review-state"]')).toHaveText('Continue in WhatsApp');
  await sheet.locator('[data-role="review-notice"]').scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('qa-attempted-handoff.png'),animations:'disabled'});

  await seed(3,120000,'sold_out');
  await sheet.getByLabel('Cut or preparation (optional)').fill('Thin slices');
  await sheet.getByRole('button',{name:'Copy request'}).click();
  await expect(sheet.getByRole('textbox',{name:'Request text'})).toBeVisible();
  await check.click();
  await expect(sheet.getByText('Some selections are not currently requestable.',{exact:false})).toBeVisible();
  // A saved visible rate and the blocking stock explanation can coexist.
  // Neither may occupy the other's painted or hit-tested rectangle.
  const rate=sheet.locator('[data-role="line-rate"]');
  const restriction=sheet.locator('[data-role="line-restriction"]');
  await expect(rate).toBeVisible();
  await expect(restriction).toBeVisible();
  const rateRect=(await rate.boundingBox())!;
  const restrictionRect=(await restriction.boundingBox())!;
  expect(restrictionRect.y, 'Stock warning must follow, not cover, the visible rate').toBeGreaterThanOrEqual(rateRect.y+rateRect.height);
  await restriction.scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('qa-stock-restriction-rate.png'),animations:'disabled'});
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


test('live stock shrink preserves valid detail focus and safely handles sold-out cuts',async({page},testInfo)=>{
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
  await page.screenshot({path:testInfo.outputPath('qa-detail-sold-out.png'),animations:'disabled'});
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
  await page.locator('.product-card[data-product="boneless"] .cut-visual').click();
  const photo=page.getByRole('dialog').locator('.detail-art img[data-product-photo]');
  await expect.poll(()=>photo.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth===800)).toBe(true);
  await expect(page.getByRole('dialog')).toHaveCSS('opacity','1');
  await expect(photo).toBeInViewport();
  await photo.evaluate((img:HTMLImageElement)=>img.decode());
  // Capture the settled image/dialog, not a transient animation frame.
  await page.screenshot({path:testInfo.outputPath('qa-detail-approved-photo.png')});
  await page.getByRole('button',{name:'Close cut details'}).click();
  expect(external).toEqual([]);
});

test('visible catalogue rates expire locally without polling and keep known stock restrictions',async({page})=>{
  let reads=0;
  const external:string[]=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1'&&['4322','8088'].includes(url.port)){
      if(url.pathname.endsWith('/public/catalogue'))reads++;
      return route.continue();
    }
    external.push(url.origin);return route.abort();
  });
  await seed(1,100000,'available',500);
  await page.clock.install();
  await page.goto('/');
  await expect(page.getByText('Current rates and stock · subject to confirmation')).toBeVisible({timeout:15000});
  const card=page.locator('[data-product="mutton-bone"].product-card');
  const rate=card.locator('[data-role="rate"]');
  await expect(rate).toContainText('1,000');
  await expect(rate).toHaveAttribute('data-kind','price');
  await expect(rate).toHaveCSS('font-weight','750');
  await card.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  const increase=card.getByRole('button',{name:'Increase Mutton with bone',exact:true});
  await expect(increase).toBeDisabled();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog');
  await expect(sheet.getByText(/Estimated total:/)).toBeVisible();
  const before=reads;
  await page.clock.fastForward(61000);
  await expect(page.getByText('Rates need rechecking · ask the shop')).toBeVisible();
  await expect(rate).toHaveText('Ask for today’s rate');
  await expect(rate).toHaveAttribute('data-kind','ask');
  await expect(rate).toHaveCSS('font-weight','500');
  await expect(sheet.getByText(/Estimated total:/)).toBeHidden();
  await expect(sheet.getByRole('button',{name:'Increase Mutton with bone',exact:true})).toBeDisabled();
  expect(reads).toBe(before);
  await seed(2,120000,'available',1000);
  await sheet.getByRole('button',{name:'Check latest rates & availability'}).click();
  await expect(sheet.getByText(/Estimated total:.*600/)).toBeVisible();
  await expect(rate).toContainText('1,200');
  await expect(rate).toHaveAttribute('data-kind','price');
  await expect(sheet.getByText('Please review the current rates and availability for: Mutton with bone.')).toBeVisible();
  expect(reads).toBe(before+1);
  expect(external).toEqual([]);
});
