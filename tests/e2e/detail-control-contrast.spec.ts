import {test,expect,type Locator} from '@playwright/test';

// Axe marked these controls incomplete when sticky sheet chrome overlapped
// offscreen elements. Scroll the actual controls clear, then verify their
// normal-text contrast on the actual opaque, non-gradient surface.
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
      if(style.opacity!=='1'||style.backgroundImage!=='none')throw Error('Non-opaque or image surface needs manual review');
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
