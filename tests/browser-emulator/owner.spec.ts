import {test,expect} from '@playwright/test';
import {initializeTestEnvironment,type RulesTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDocFromServer,Timestamp} from 'firebase/firestore';
import {readFileSync} from 'node:fs';
import {products} from '../../src/data/products';

if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8088'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw Error('Refusing non-local emulators');
let env:RulesTestEnvironment;
const stamp=new Timestamp(1,0);
test.beforeAll(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-moin-security',firestore:{host:'127.0.0.1',port:8088,rules:readFileSync(new URL('../../firebase/firestore.rules',import.meta.url),'utf8')}});
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context=>setDoc(doc(context.firestore(),'public','catalogue'),{
    schemaVersion:1,revision:1,operationId:'bootstrap',updatedAt:stamp,acceptingRequests:true,showPrices:true,
    offers:Object.fromEntries(products.map(p=>[p.id,{enabled:true,pricePaise:(p.category==='Chicken'||p.id==='kidney')?null:100000,priceVisibility:(p.category==='Chicken'||p.id==='kidney')?'ask':'inherit',availability:'available',stockQuantity:null,priceUpdatedAt:stamp,availabilityUpdatedAt:stamp}]))
  }));
});
test.afterAll(async()=>{await env?.cleanup();});
test('owner membership gates editing, session is separate from public, audited save and revocation work',async({page},testInfo)=>{
  const external:string[]=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1'&&['4322','8088','9099'].includes(url.port))return route.continue();
    external.push(url.origin);return route.abort();
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/admin/');
  await expect(page.getByRole('button',{name:'Continue with Google'})).toBeVisible({timeout:15000});
  await page.evaluate(()=>window.dispatchEvent(new Event('qa-create-owner')));
  await expect(page.getByRole('heading',{name:'Access not authorised'})).toBeVisible({timeout:15000});
  const html=page.locator('html');
  await expect(html).not.toHaveAttribute('data-qa-owner-user','absent');
  const uid=await html.getAttribute('data-qa-owner-user');
  expect(uid).toBeTruthy();
  await expect(html).toHaveAttribute('data-qa-public-user','absent');
  await expect(page.getByRole('button',{name:'Save changes'})).toHaveCount(0);
  await env.withSecurityRulesDisabled(async context=>setDoc(doc(context.firestore(),'admins',uid!),{active:true}));
  await page.reload();
  await expect(page.getByRole('heading',{name:"Today's counter"})).toBeVisible({timeout:15000});
  await expect(html).toHaveAttribute('data-qa-owner-user',uid!);
  await expect(html).toHaveAttribute('data-qa-public-user','absent');
  await page.screenshot({path:testInfo.outputPath('qa-owner-overview.png'),animations:'disabled'});
  // A phone owner should reach the daily product controls directly, without
  // scrolling past two summary panels and shop-wide settings.
  const shortcut=page.getByRole('button',{name:'Find a product',exact:true});
  for(const width of [320,390]){
    await page.setViewportSize({width,height:844});
    await page.evaluate(()=>scrollTo(0,0));
    await expect(shortcut).toBeInViewport();
    const bounds=await shortcut.boundingBox();
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
    await shortcut.focus();
    await page.keyboard.press('Enter');
    const search=page.getByRole('searchbox',{name:'Find a product'});
    await expect(search).toBeFocused();
    await expect(search).toBeInViewport();
    await expect(search).toHaveValue('');
    await expect(page.getByRole('button',{name:'Save changes'})).toBeDisabled();
  }
  await page.setViewportSize({width:390,height:844});
  const rate=page.getByRole('textbox',{name:'Mutton with bone rate in rupees'});
  const mutton=page.getByRole('group',{name:'Mutton with bone',exact:true});
  const muttonEdit=mutton.locator('details.owner-edit > summary');
  await expect(muttonEdit).toBeVisible();
  await expect(rate).toBeHidden();
  await expect(muttonEdit).toContainText('₹1000.00');
  await expect(muttonEdit).toContainText('Stock unknown');
  // The category controls should form a balanced, fully usable mobile grid.
  const filters=page.getByRole('group',{name:'Product category'});
  for(const width of [320,390,768]){
    await page.setViewportSize({width,height:844});
    const boxes=await filters.getByRole('button').evaluateAll(buttons=>buttons.map(button=>{
      const r=button.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,scroll:button.scrollWidth,client:button.clientWidth};
    }));
    expect(boxes).toHaveLength(4);
    for(const box of boxes){expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);expect(box.scroll).toBeLessThanOrEqual(box.client+1);}
    if(width<=390){
      expect(Math.abs(boxes[0].y-boxes[1].y)).toBeLessThan(1);
      expect(Math.abs(boxes[2].y-boxes[3].y)).toBeLessThan(1);
      expect(Math.abs(boxes[0].width-boxes[1].width)).toBeLessThan(1);
      expect(boxes[2].y-boxes[0].y).toBeGreaterThanOrEqual(52);
    }else expect(Math.max(...boxes.map(b=>b.y))-Math.min(...boxes.map(b=>b.y))).toBeLessThan(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
  await page.setViewportSize({width:320,height:844});
  const enlarged=await page.addStyleTag({content:'html {font-size:200% !important}'});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  for(const button of await filters.getByRole('button').all()){
    await expect(button).toBeVisible();
    expect(await button.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  }
  await enlarged.evaluate(el=>el.parentNode?.removeChild(el));
  await page.setViewportSize({width:390,height:844});
  await filters.scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('qa-owner-filters.png'),animations:'disabled'});
  await mutton.scrollIntoViewIfNeeded();
  const compactHeight=(await mutton.boundingBox())!.height;
  await page.screenshot({path:testInfo.outputPath('qa-owner-inventory.png'),animations:'disabled'});
  await muttonEdit.focus();
  await page.keyboard.press('Enter');
  await expect(rate).toBeVisible();
  await expect(rate).toBeEnabled();
  expect((await mutton.boundingBox())!.height).toBeGreaterThan(compactHeight+100);
  const ownerSearch=page.getByRole('searchbox',{name:'Find a product'});
  await expect(ownerSearch).toHaveAttribute('maxlength','80');
  await rate.fill('1100');
  await ownerSearch.fill('  KALEJI  ');
  await expect(page.locator('.owner-product:visible')).toHaveCount(2);
  const liverGroup=page.getByRole('group',{name:/^Liver only\s*Kaleji$/});
  await expect(liverGroup).toBeVisible();
  await expect(liverGroup.locator('.owner-local-cut')).toHaveText('Kaleji');
  await expect(liverGroup.locator('img.owner-cut-photo')).toHaveAttribute('src','/art/products/batch-01/mutton-liver-320.webp');
  await expect(rate).not.toBeVisible();
  await page.getByRole('button',{name:'Chicken',exact:true}).click();
  await expect(page.locator('.owner-product:visible')).toHaveCount(0);
  await page.getByRole('button',{name:'Reset filters',exact:true}).click();
  await expect(ownerSearch).toBeFocused();
  await expect(ownerSearch).toHaveValue('');
  await expect(page.locator('.owner-product:visible')).toHaveCount(18);
  await expect(rate).toHaveValue('1100');
  // Simulate the existing test-only membership-read failure while inventory
  // has an unsaved edit. Recovery must not discard or publish the draft.
  await page.evaluate(()=>{sessionStorage.setItem('qa-campaign-access-fail','1');window.dispatchEvent(new Event('focus'));});
  const retryInventory=page.getByRole('button',{name:'Retry inventory access'});
  await expect(retryInventory).toBeVisible({timeout:15000});
  await expect(rate).toBeDisabled();
  await expect(rate).toHaveValue('1100');
  await expect(page.getByRole('button',{name:'Save changes'})).toBeDisabled();
  await retryInventory.click();
  await expect(rate).toBeEnabled({timeout:15000});
  await expect(rate).toHaveValue('1100');
  await expect(page.getByText('Access verified. Your inventory draft is preserved.')).toBeVisible();
  await env.withSecurityRulesDisabled(async context=>{
    const data=(await getDocFromServer(doc(context.firestore(),'public','catalogue'))).data()!;
    expect(data.revision).toBe(1);
    expect(data.offers['mutton-bone'].pricePaise).toBe(100000);
  });
  await rate.fill('1000.00');

  for(const width of [320,390,768]){
    await page.setViewportSize({width,height:844});
    const item=page.getByRole('group',{name:'Mutton with bone',exact:true});
    await expect(item).toBeVisible();
    await expect(item.locator('img.owner-cut-photo')).toHaveAttribute('src','/art/products/batch-01/mutton-with-bone-320.webp');
    await expect(item.locator('img.owner-cut-photo')).toHaveAttribute('alt','');
    // A representative image comes from the same shared map. No cut is left with only a drawing.
    const brain=page.getByRole('group',{name:'Brain',exact:true});
    await expect(brain).toBeVisible();
    await expect(brain.locator('img.owner-cut-photo')).toHaveAttribute('src','/art/products/batch-01/mutton-brain-representative-320.webp');
    await expect(brain.locator('img.owner-cut-photo')).toHaveAttribute('alt','');
    await expect(page.locator('svg.owner-cut-mark')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
  }
  await page.setViewportSize({width:390,height:844});
  await rate.scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('qa-owner-edit.png'),animations:'disabled'});
  await page.getByRole('button',{name:'Chicken',exact:true}).click();
  await expect(rate).not.toBeVisible();
  const chicken=page.getByRole('group',{name:'Skinless chicken',exact:true});
  await expect(chicken).toBeVisible();
  await chicken.locator('details.owner-edit > summary').click();
  await expect(page.getByRole('textbox',{name:'Skinless chicken rate in rupees'})).toBeVisible();
  await expect(page.getByRole('textbox',{name:'Skinless chicken rate in rupees'})).toBeEnabled();
  await expect(chicken.getByText('Daily rate · confirm with the shop', {exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'All',exact:true}).click();
  const kidney=page.getByRole('group',{name:'Kidney',exact:true});
  await kidney.locator('details.owner-edit > summary').click();
  await expect(kidney.getByRole('textbox',{name:'Kidney rate in rupees'})).toBeEnabled();
  await expect(kidney.getByText('Charging unit unconfirmed · no numeric rate',{exact:true})).toHaveCount(0);
  await kidney.getByText('Rate visibility',{exact:true}).click();
  await expect(kidney.getByRole('combobox',{name:'Kidney rate display'})).toBeEnabled();
  await rate.fill('1200');
  await muttonEdit.click();
  await expect(rate).toBeHidden();
  await expect(muttonEdit).toContainText('₹1200');
  await muttonEdit.click();
  await expect(rate).toHaveValue('1200');
  await page.getByRole('checkbox',{name:'Changed only'}).check();
  await expect(page.getByRole('textbox',{name:'Skinless chicken rate in rupees'})).not.toBeVisible();
  await expect(rate).toBeVisible();
  await rate.fill('1000.00');
  await expect(mutton).toBeHidden();
  await expect(ownerSearch).toBeFocused();
  await expect(page.getByText('0 of 18 shown. Your draft is preserved.')).toBeVisible();
  await expect(page.getByRole('button',{name:'Save changes'})).toBeDisabled();
  await page.getByRole('button',{name:'Reset filters',exact:true}).click();
  await expect(ownerSearch).toBeFocused();
  await expect(rate).toBeVisible();
  await rate.fill('1200');
  await expect(rate).toBeFocused();
  // QA-only wrapper throws after the real transaction has committed.
  await page.evaluate(()=>sessionStorage.setItem('qa-lose-ack','1'));
  await page.getByRole('button',{name:'Save changes'}).click();
  await expect(page.getByRole('button',{name:'Verify / retry'})).toBeVisible({timeout:15000});
  const recorded=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('moin-owner-pending-v1')??'null'));
  expect(recorded?.intent?.operationId).toBeTruthy();
  await page.reload();
  await expect(page.getByRole('button',{name:'Verify / retry'})).toBeVisible({timeout:15000});
  await expect(muttonEdit).toContainText('₹1200.00');
  await muttonEdit.click();
  await expect(rate).toBeVisible();
  await expect(rate).toHaveValue('1200.00');
  await expect(rate).toBeDisabled();
  await page.getByRole('button',{name:'Verify / retry'}).click();
  await expect(page.getByText('Saved successfully. Revision 2.')).toBeVisible({timeout:15000});
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('moin-owner-pending-v1'))).toBeNull();
  // Expired recovery must retain its review requirement across reload and
  // a cancelled sign-out, without leaving any of the expired payload.
  await page.evaluate(()=>sessionStorage.setItem('moin-owner-pending-v1','invalid-inventory-payload'));
  await page.reload();
  const review=page.getByRole('region',{name:'Previous save needs review'});
  await expect(review).toBeVisible({timeout:15000});
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('moin-owner-pending-v1'))).toBe('audit-review-required');
  await expect(page.getByRole('button',{name:'Save changes'})).toBeDisabled();
  await page.reload();
  await expect(review).toBeVisible({timeout:15000});
  const signOut=page.getByRole('button',{name:'Sign out',exact:true});
  const confirmation=page.waitForEvent('dialog',{timeout:5000}).then(async dialog=>{
    const message=dialog.message();
    await dialog.dismiss();
    expect(message).toContain('audit');
  });
  await signOut.click();
  await confirmation;
  await expect(review).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('moin-owner-pending-v1'))).toBe('audit-review-required');
  await expect(page.getByRole('button',{name:'Campaigns',exact:true})).toBeDisabled();
  await review.getByRole('button',{name:'I have checked the previous save'}).click();
  await expect(review).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('moin-owner-pending-v1'))).toBeNull();
  // Campaign recovery follows the same privacy and reload contract.
  await page.evaluate(()=>sessionStorage.setItem('moin-campaign-pending-v1','invalid-campaign-payload'));
  await page.reload();
  const campaignReview=page.getByRole('heading',{name:'Check the previous campaign save'});
  await expect(campaignReview).toBeVisible({timeout:15000});
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('moin-campaign-pending-v1'))).toBe('audit-review-required');
  await page.reload();
  await expect(campaignReview).toBeVisible({timeout:15000});
  await expect(page.getByRole('button',{name:'Publish specials'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Inventory',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'I have checked the campaign audit'}).click();
  await expect(campaignReview).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('moin-campaign-pending-v1'))).toBeNull();
  await page.getByRole('button',{name:'Inventory',exact:true}).click();
  await expect(rate).toBeHidden();
  await muttonEdit.click();
  await expect(rate).toHaveValue('1200.00');
  // Backup restore is a draft, not a write.
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export draft'}).click();
  const download=await downloadPromise;
  const backup=await download.path();
  expect(backup).toBeTruthy();
  await page.locator('input[type="file"]').setInputFiles(backup!);
  await expect(page.getByText('Backup loaded into the draft. Review all changes before saving. Nothing has been published.')).toBeVisible();
  await expect(page.getByRole('button',{name:'Save changes'})).toBeDisabled();
  await expect(rate).toBeEnabled();
  const stock=page.getByRole('textbox',{name:'Mutton with bone stock in grams'});
  await stock.focus();
  await expect.poll(()=>stock.evaluate(el=>{const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===el;})).toBe(true);
  // Campaigns have a separate audited revision and exact lost-ack recovery.
  await page.getByRole('button',{name:'Campaigns',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Daily specials'})).toBeVisible({timeout:15000});
  // Local draft editing only: retain surviving row identity, restore focus
  // after deletion, and keep select focus when the product changes.
  const addSpecial=page.getByRole('button',{name:'Add special'});
  await addSpecial.click();
  const firstSpecial=page.getByRole('combobox',{name:'Special 1 product'});
  await expect(firstSpecial).toBeFocused();
  await firstSpecial.selectOption('leg');
  await expect(firstSpecial).toBeFocused();
  await page.getByRole('textbox',{name:'Special 1 headline'}).fill('Temporary first draft');
  await addSpecial.click();
  const secondSpecial=page.getByRole('combobox',{name:'Special 2 product'});
  await expect(secondSpecial).toBeFocused();
  await secondSpecial.selectOption('boneless');
  await expect(secondSpecial).toBeFocused();
  await page.getByRole('textbox',{name:'Special 2 headline'}).fill('Surviving draft');
  const survivingRow=await secondSpecial.locator('xpath=ancestor::fieldset').getAttribute('data-campaign-row');
  expect(survivingRow).toBeTruthy();
  await page.getByRole('button',{name:'Remove special 1'}).focus();
  await page.keyboard.press('Enter');
  await expect(firstSpecial).toBeFocused();
  await expect(firstSpecial).toHaveValue('boneless');
  await expect(firstSpecial.locator('xpath=ancestor::fieldset')).toHaveAttribute('data-campaign-row',survivingRow!);
  await expect(page.getByRole('textbox',{name:'Special 1 headline'})).toHaveValue('Surviving draft');
  await page.getByRole('button',{name:'Remove special 1'}).focus();
  await page.keyboard.press('Enter');
  await expect(addSpecial).toBeFocused();
  await expect(page.getByRole('button',{name:'Publish specials'})).toBeDisabled();
  await addSpecial.click();
  await expect(firstSpecial).toBeFocused();
  await firstSpecial.selectOption('mutton-bone');
  await page.getByRole('textbox',{name:'Special 1 headline'}).fill('Counter selection');
  await page.getByRole('checkbox',{name:'Special 1 enabled'}).check();
  await page.evaluate(()=>sessionStorage.setItem('qa-campaign-lose-ack','1'));
  await page.getByRole('button',{name:'Publish specials'}).click();
  await expect(page.getByRole('button',{name:'Verify campaign save'})).toBeVisible({timeout:15000});
  const campaignRecord=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('moin-campaign-pending-v1')??'null'));
  expect(campaignRecord?.intent?.operationId).toBeTruthy();
  await page.reload();
  await expect(page.getByRole('button',{name:'Verify campaign save'})).toBeVisible({timeout:15000});
  await expect(page.getByRole('textbox',{name:'Special 1 headline'})).toHaveValue('Counter selection');
  await expect(page.getByRole('textbox',{name:'Special 1 headline'})).toBeDisabled();
  await page.evaluate(()=>{sessionStorage.setItem('qa-campaign-access-fail','1');window.dispatchEvent(new Event('focus'));});
  await expect(page.getByRole('button',{name:'Retry access check'})).toBeVisible({timeout:15000});
  await expect(page.getByRole('button',{name:'Verify campaign save'})).toBeDisabled();
  await page.getByRole('button',{name:'Retry access check'}).click();
  await expect(page.getByRole('button',{name:'Verify campaign save'})).toBeEnabled({timeout:15000});
  await page.getByRole('button',{name:'Verify campaign save'}).click();
  await expect(page.getByText('Campaign saved. Revision 1.')).toBeVisible({timeout:15000});
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('moin-campaign-pending-v1'))).toBeNull();
  await expect(page.getByRole('textbox',{name:'Special 1 headline'})).toBeEnabled();
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    const current=(await getDocFromServer(doc(db,'public','campaigns'))).data()!;
    expect(current.revision).toBe(1);
    expect(current.operationId).toBe(campaignRecord.intent.operationId);
    const audit=(await getDocFromServer(doc(db,'campaignAudit',current.operationId))).data()!;
    expect(audit.actorUid).toBe(uid);
    expect(audit.snapshot).toEqual(current);
  });
  await page.getByRole('heading',{name:'Daily specials'}).scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('qa-campaigns.png'),animations:'disabled'});
  for(const width of [320,390,768]){
    await page.setViewportSize({width,height:844});
    const headline=page.getByRole('textbox',{name:'Special 1 headline'});
    await headline.focus();
    await expect.poll(()=>headline.evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;})).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('textbox',{name:'Special 1 headline'}).focus();
  await page.screenshot({path:testInfo.outputPath('qa-campaign-edit.png'),animations:'disabled'});
  await page.getByRole('button',{name:'Inventory',exact:true}).click();
  await expect(muttonEdit).toContainText('₹1200.00');
  await expect(rate).toBeHidden();
  await muttonEdit.click();
  await expect(rate).toHaveValue('1200.00');
  // A campaign-only membership retry cannot establish inventory freshness.
  await expect(retryInventory).toBeVisible();
  await expect(rate).toBeDisabled();
  await expect(page.getByRole('button',{name:'Save changes'})).toBeDisabled();
  await retryInventory.click();
  await expect(rate).toBeEnabled({timeout:15000});
  await expect(rate).toHaveValue('1200.00');
  await expect(page.getByText('Access verified. Your inventory draft is preserved.')).toBeVisible();
  await page.locator('.owner-tools').scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('qa-owner-recovered.png'),animations:'disabled'});
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    const current=(await getDocFromServer(doc(db,'public','catalogue'))).data()!;
    expect(current.revision).toBe(2);
    expect(current.operationId).toBe(recorded.intent.operationId);
    expect(current.offers['mutton-bone'].pricePaise).toBe(120000);
    const audit=(await getDocFromServer(doc(db,'audit',current.operationId))).data()!;
    expect(audit.actorUid).toBe(uid);
    expect(audit.snapshot).toEqual(current);
  });
  // A newer server revision while access is paused must not rebase an
  // unsaved local draft implicitly or permit publication of stale values.
  await rate.fill('1300');
  await page.evaluate(()=>{sessionStorage.setItem('qa-campaign-access-fail','1');window.dispatchEvent(new Event('focus'));});
  await expect(retryInventory).toBeVisible({timeout:15000});
  await expect(rate).toBeDisabled();
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    const ref=doc(db,'public','catalogue');
    const current=(await getDocFromServer(ref)).data()!;
    // Simulate a concurrent publication in the disposable emulator only.
    await setDoc(ref,{...current,revision:3,operationId:'qa-concurrent-inventory',offers:{
      ...current.offers,'mutton-bone':{...current.offers['mutton-bone'],pricePaise:140000}
    }});
  });
  await retryInventory.click();
  await expect(page.getByText('The catalogue changed while editing was paused. Export your draft, then reload and review the latest revision before saving.')).toBeVisible({timeout:15000});
  await expect(rate).toHaveValue('1300');
  await expect(rate).toBeDisabled();
  await expect(page.getByRole('button',{name:'Save changes'})).toBeDisabled();
  const pausedBackup=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export draft'}).click();
  expect(await (await pausedBackup).path()).toBeTruthy();
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    const current=(await getDocFromServer(doc(db,'public','catalogue'))).data()!;
    expect(current.revision).toBe(3);
    expect(current.operationId).toBe('qa-concurrent-inventory');
    expect(current.offers['mutton-bone'].pricePaise).toBe(140000);
    await setDoc(doc(db,'admins',uid!),{active:false});
  });
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.getByRole('heading',{name:'Access not authorised'})).toBeVisible({timeout:15000});
  await expect(rate).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Save changes'})).toHaveCount(0);
  await page.getByRole('button',{name:'Sign out'}).click();
  await expect(page.getByRole('button',{name:'Continue with Google'})).toBeVisible();
  await page.evaluate(()=>window.dispatchEvent(new Event('qa-probe-auth')));
  await expect(html).toHaveAttribute('data-qa-owner-user','absent');
  await expect(html).toHaveAttribute('data-qa-public-user','absent');
  expect(external).toEqual([]);
});
