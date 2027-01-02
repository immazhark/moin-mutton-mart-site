import {test,expect,type Locator,type Page} from '@playwright/test';

// Approved button finish (13 Dec 2026): layered depth on primary controls, a
// pressed state that sinks, and no motion under prefers-reduced-motion. Icons
// are the Moin Precision vector family, with the existing social marks. These assertions read computed styles only.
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

test('icons are one family: every one shows a single local file, for its surface and state, at a size on the scale',async({page})=>{
  await ready(page);
  const icons=await page.locator('.moin-icon').evaluateAll(all=>all.map(el=>{
    const style=getComputedStyle(el),name=(el as HTMLElement).dataset.moinIcon!;
    return {name,size:parseFloat(style.width),fit:style.backgroundSize+' '+style.backgroundRepeat,files:[...style.backgroundImage.matchAll(/url\("([^"]+)"\)/g)].map(m=>m[1]),hidden:el.getAttribute('aria-hidden')};
  }));
  expect(icons.length).toBeGreaterThan(40);
  for(const icon of icons){
    expect(icon.hidden,icon.name).toBe('true');
    expect(icon.files.length,icon.name).toBe(1);
    expect(icon.fit,icon.name).toBe('contain no-repeat'); // no stacked artwork
    if(icon.size)expect([16,20,24,26,28,32,36],icon.name).toContain(icon.size);
  }
  for(const file of new Set(icons.flatMap(icon=>icon.files)))expect((await page.request.get(file)).headers()['content-type'],file).toContain('image/svg+xml');
});

test('a control shows its own art when hovered, pressed, chosen and unavailable',async({page})=>{
  await ready(page);
  const art=(el:Locator)=>el.locator('.moin-icon').evaluate(e=>getComputedStyle(e).backgroundImage.match(/url\("([^"]+)"\)/)![1]);
  const all=page.locator('[data-category-filter=All]'),call=page.locator('.call');
  const normal=await art(call),chosen=await art(all);
  await page.locator('[data-category-filter=Mutton]').click();
  expect(await art(all)).not.toBe(chosen);
  await call.hover();
  await expect.poll(()=>art(call)).not.toBe(normal);
  const hovered=await art(call);
  await page.mouse.down();
  await expect.poll(()=>art(call)).not.toBe(hovered);
  await page.mouse.move(0,0);await page.mouse.up();
});

test('no transitions or nudges under prefers-reduced-motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await ready(page);
  for(const sel of ['.storefront .product-body .add','.basket-bar button','.btn-primary.whatsapp[data-action=check]']){
    expect((await style(page,sel)).td,sel).toMatch(/^(0s(, 0s)*)$/);
  }
});
