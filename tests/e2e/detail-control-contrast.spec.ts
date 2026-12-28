import {test,expect,type Locator} from '@playwright/test';
import {cutNote} from '../support/cut-note';

// Axe marked these controls incomplete when sticky sheet chrome overlapped
// offscreen elements. Scroll the actual controls clear, then verify their
// normal-text contrast on the actual opaque surface, or on each stop of a linear gradient.
async function verifyControl(control:Locator){
  await expect(control).toBeVisible();
  await control.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest'}));
  const inspect=()=>control.evaluate(el=>{
    const rect=el.getBoundingClientRect();
    const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
    const clear=rect.top>=0&&rect.bottom<=innerHeight+1&&!!hit&&(hit===el||el.contains(hit));
    const rgb=(value:string)=>{
      const match=value.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/);
      if(!match)throw Error('Unsupported computed color: '+value);
      return {channels:match.slice(1,4).map(Number),alpha:match[4]===undefined?1:Number(match[4])};
    };
    const luminance=(values:number[])=>values.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const foreground=rgb(getComputedStyle(el).color);
    if(foreground.alpha!==1)throw Error('Translucent foreground needs manual review');
    for(let node:Element|null=el;node;node=node.parentElement){
      const style=getComputedStyle(node);
      if(style.opacity!=='1')throw Error('Non-opaque surface needs manual review');
      if(style.backgroundImage!=='none'){
        // A linear gradient is checked at every colour stop; the worst stop sets the ratio.
        if(!/^linear-gradient\(/.test(style.backgroundImage))throw Error('Image surface needs manual review');
        const stops=style.backgroundImage.match(/rgba?\([^)]*\)/g)?.map(rgb)??[];
        if(stops.length<2||stops.some(stop=>stop.alpha!==1))throw Error('Gradient stops need to be opaque');
        const a=luminance(foreground.channels);
        const ratio=Math.min(...stops.map(stop=>{const b=luminance(stop.channels);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);}));
        return {clear,ratio,text:el.textContent?.trim(),foreground:getComputedStyle(el).color,background:style.backgroundImage};
      }
      const bg=rgb(style.backgroundColor);
      if(bg.alpha===0)continue;
      if(bg.alpha!==1)throw Error('Translucent background needs manual review');
      const a=luminance(foreground.channels),b=luminance(bg.channels);
      return {clear,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),text:el.textContent?.trim(),foreground:getComputedStyle(el).color,background:style.backgroundColor};
    }
    throw Error('Missing opaque surface');
  });
  await expect.poll(async()=> (await inspect()).clear,{message:'Control should be clear of sticky sheet or fixed navigation'}).toBe(true);
  const evidence=await inspect();
  expect(evidence.ratio,JSON.stringify(evidence)).toBeGreaterThanOrEqual(4.5);
  console.log('CONTROL_CONTRAST',JSON.stringify(evidence));
}

test('detail quantity pills and add action remain readable in actual scrolled states',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('.product-card[data-product="boneless"] .cut-visual').click();
  const detail=page.getByRole('dialog',{name:'Boneless mutton'});
  await expect(detail).toHaveCSS('opacity','1');
  const pills=detail.locator('button[data-steps]');
  await expect(pills.first()).toBeVisible();
  expect(await pills.count()).toBeGreaterThanOrEqual(2);
  for(const pill of await pills.all())await verifyControl(pill);
  await pills.nth(1).click();
  await expect(pills.nth(1)).toHaveAttribute('aria-pressed','true');
  await verifyControl(pills.nth(1));
  await verifyControl(pills.first());
  await verifyControl(detail.locator('[data-action="detail-add"]'));
  await detail.getByRole('button',{name:'Close cut details'}).click();
  await expect(detail).toBeHidden();
});


test('review text and stock-independent actions have readable contrast when scrolled clear',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await expect(sheet).toHaveCSS('opacity','1');
  await cutNote(sheet);
  // Explicitly address the opaque receipt nodes in the saved incomplete axe
  // reports. The delivery title and the no-payment line are intro text (steps 02, 03).
  // No assertion about gradients, photos or other screen-reader use.
  for(const selector of [
    '.receipt-intro > div > strong','.receipt-intro > div > small',
    '.receipt-intro > span','.line-product > h3','.line .link-btn',
    '[data-role="cut-label"]','.note > summary','.fulfil button strong',
  ]){
    const nodes=sheet.locator(selector);
    expect(await nodes.count(),selector).toBeGreaterThan(0);
    for(const node of await nodes.all())await verifyControl(node);
  }
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  const handoff=sheet.getByRole('link',{name:'Continue with unpriced enquiry'});
  await verifyControl(handoff);
  await verifyControl(sheet.locator('[data-role="review-notice"]'));
  for(const node of await sheet.locator('.destination').all())await verifyControl(node);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});

test('visit details, contact actions and FAQs retain readable contrast after scrolling into view',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
  for(const selector of ['.visit-address > strong','.visit-address > span','.visit-actions > a','.order-guide summary']){
    const nodes=page.locator(selector);
    expect(await nodes.count(),selector).toBeGreaterThan(0);
    for(const node of await nodes.all())await verifyControl(node);
  }
});
