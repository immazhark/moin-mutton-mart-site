import {test,expect,type Page} from '@playwright/test';

// Approved button and icon finish (13 Dec 2026): layered depth on primary
// controls, a pressed state that sinks, duotone icons, and no motion under
// prefers-reduced-motion. These assertions read computed styles only.
const SIZES=[{width:390,height:844},{width:1440,height:900}];

async function ready(page:Page){
  await page.goto('/');
  await expect(page.locator('.storefront .product-body .add').first()).toBeEnabled();
}
const style=(page:Page,sel:string)=>page.locator(sel).first().evaluate((el)=>{const c=getComputedStyle(el);return{bg:c.backgroundImage,shadow:c.boxShadow,td:c.transitionDuration,tf:c.transform};});

for(const size of SIZES){
  test(`primary controls have layered depth at ${size.width}px`,async({page})=>{
    await page.setViewportSize(size);await ready(page);
    for(const sel of ['.storefront .product-body .add','.basket-bar button','.btn-primary.whatsapp[data-action=check]']){
      const s=await style(page,sel);
      expect(s.bg,`${sel} background`).toContain('linear-gradient');
      expect(s.shadow,`${sel} shadow`).toContain('inset');
    }
  });

  test(`pressed add button sinks at ${size.width}px`,async({page})=>{
    await page.setViewportSize(size);await ready(page);
    const add=page.locator('.storefront .product-body .add').first();
    await add.evaluate((el)=>el.scrollIntoView({block:'center'})); // keep it clear of the fixed dock
    const box=(await add.boundingBox())!;
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    await expect.poll(async()=>(await style(page,'.storefront .product-body .add')).tf).not.toBe('none');
    await expect.poll(()=>add.evaluate((el)=>new DOMMatrix(getComputedStyle(el).transform).m42)).toBeGreaterThanOrEqual(1.9); // settles at 2px after the .12s transition
    await page.mouse.move(0,0);await page.mouse.up(); // leave the control so no click fires
  });
}

test('icon tint is a duotone fill, not a 14% wash',async({page})=>{
  await ready(page);
  for(const id of ['basket','store','home','bolt','phone','message','search']){
    const o=await page.evaluate((n)=>{const p=document.querySelector(`#moin-g-${n} .gd`);return p?{op:getComputedStyle(p).fillOpacity,fill:getComputedStyle(p).fill}:null;},id);
    expect(o,`${id} has a tint shape`).not.toBeNull();
    expect(Number(o!.op),`${id} fill-opacity`).toBeGreaterThanOrEqual(0.5);
    expect(Number(o!.op),`${id} fill-opacity is not the default 1`).toBeLessThan(1);
    expect(o!.fill,`${id} fill is the gold accent`).not.toBe('none');
  }
});

test('Quick order keeps its raised gold medallion with the new finish',async({page})=>{
  await page.setViewportSize({width:390,height:844});await ready(page);
  const s=await page.locator('.app-dock a[data-dock=quick] svg').evaluate((el)=>{const c=getComputedStyle(el);return{bg:c.backgroundImage,shadow:c.boxShadow,radius:c.borderRadius};});
  expect(s.bg).toContain('linear-gradient');
  expect(s.shadow).toContain('inset');
});

test('no transitions or nudges under prefers-reduced-motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await ready(page);
  for(const sel of ['.storefront .product-body .add','.basket-bar button','.btn-primary.whatsapp[data-action=check]']){
    expect((await style(page,sel)).td,sel).toMatch(/^(0s(, 0s)*)$/);
  }
});
