import {test,expect,type Page} from '@playwright/test';

// Approved button finish (13 Dec 2026): layered depth on primary controls, a
// pressed state that sinks, and no motion under prefers-reduced-motion. Icons
// are one family, Phosphor regular with fill for the active item (MMM-UI-RC-01). These assertions read computed styles only.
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

test('icons are one family: each use has its symbol, each symbol is used, and sizes are on the scale',async({page})=>{
  await ready(page);
  const r=await page.evaluate(()=>{
    const ids=[...document.querySelectorAll('symbol')].map(s=>s.id),trees=[document,...[...document.querySelectorAll('template')].map(t=>t.content)];
    const uses=trees.flatMap(t=>[...t.querySelectorAll('use')]).map(u=>u.getAttribute('href')!.slice(1));
    return {
      ids,missing:uses.filter(u=>!ids.includes(u)),unused:ids.filter(id=>!uses.includes(id)),
      boxes:[...new Set([...document.querySelectorAll('symbol')].map(s=>s.getAttribute('viewBox')))],
      parts:document.querySelectorAll('symbol :not(path)').length,
      sizes:[...new Set([...document.querySelectorAll('svg:has(use)')].map(s=>s.getAttribute('width')))].sort(),
    };
  });
  expect(new Set(r.ids).size).toBe(r.ids.length);
  expect(r.missing).toEqual([]);expect(r.unused).toEqual([]);
  expect(r.boxes).toEqual(['0 0 256 256']);expect(r.parts).toBe(0);
  for(const size of r.sizes)expect(['16','20','24','28']).toContain(size);
});

test('no transitions or nudges under prefers-reduced-motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await ready(page);
  for(const sel of ['.storefront .product-body .add','.basket-bar button','.btn-primary.whatsapp[data-action=check]']){
    expect((await style(page,sel)).td,sel).toMatch(/^(0s(, 0s)*)$/);
  }
});
