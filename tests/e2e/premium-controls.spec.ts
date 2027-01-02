import {test,expect,type Locator,type Page} from '@playwright/test';

// Approved button finish (13 Dec 2026): layered depth on primary controls, a
// pressed state with stable hit geometry, and no motion under prefers-reduced-motion. Icons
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

  test(`pressed add button preserves the hit area at ${size.width}px`,async({page})=>{
    await page.setViewportSize(size);await ready(page);
    const add=page.locator('.storefront .product-body .add').first();
    await add.evaluate((el)=>el.scrollIntoView({block:'center'})); // keep it clear of the fixed dock
    const box=(await add.boundingBox())!;
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    await expect.poll(async()=>(await style(page,'.storefront .product-body .add')).tf).toBe('none');
    await expect.poll(async()=>(await add.boundingBox())).toEqual(box);
    await expect.poll(async()=>(await style(page,'.storefront .product-body .add')).shadow).toContain('inset');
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

test('pointer feedback keeps the same asset; selection still changes art',async({page})=>{
  await ready(page);
  const art=(el:Locator)=>el.locator('.moin-icon').evaluate(e=>getComputedStyle(e).backgroundImage.match(/url\("([^"]+)"\)/)![1]);
  const all=page.locator('[data-category-filter=All]'),call=page.locator('.call');
  const normal=await art(call),chosen=await art(all);
  await page.locator('[data-category-filter=Mutton]').click();
  expect(await art(all)).not.toBe(chosen);
  await call.hover();
  await expect.poll(()=>call.locator('.moin-icon').evaluate(e=>getComputedStyle(e).filter)).toBe('brightness(1.15)');
  expect(await art(call)).toBe(normal);
  await page.mouse.down();
  await expect.poll(()=>call.locator('.moin-icon').evaluate(e=>getComputedStyle(e).filter)).toBe('brightness(0.9)');
  expect(await art(call)).toBe(normal);
  await page.mouse.move(0,0);await page.mouse.up();
});

test('no transitions or nudges under prefers-reduced-motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await ready(page);
  for(const sel of ['.storefront .product-body .add','.basket-bar button','.btn-primary.whatsapp[data-action=check]']){
    expect((await style(page,sel)).td,sel).toMatch(/^(0s(, 0s)*)$/);
  }
});

// Exercise actual pointer entry/exit with cache-cold artwork, not just screenshots.
// Every visible icon control in each opened surface must retain its painted URL.
for(const width of [390,1440])test('hover sweep: stable artwork and stable hit boxes at '+width,async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width,height:900});await ready(page);
  await page.evaluate(()=>document.fonts.ready);
  const sweep=async(scope:Locator)=>{
    const controls=await scope.locator('a.moin-control:visible,button.moin-control:visible:not(:disabled):not([aria-disabled=true]),summary:visible,.site-nav a:visible,.cut-visual:visible:not(:disabled),.chip:visible:not(:disabled),.cut-list button:visible,.picks button:visible,.dishes select:visible').all();
    let checked=0;
    for(const control of controls){
      if(!await control.isVisible())continue;
      await page.mouse.move(0,0);
      await control.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      if(!await control.isVisible())continue;
      const snapshot=()=>control.evaluate(el=>{
        const r=el.getBoundingClientRect(),s=getComputedStyle(el);
        return {w:r.width,h:r.height,radius:s.borderRadius,weight:s.fontWeight,art:[...el.querySelectorAll('.moin-icon')].map(i=>getComputedStyle(i).backgroundImage),after:s.display==='flex'&&el.tagName==='SUMMARY'?getComputedStyle(el,'::after').backgroundImage:null};
      });
      const before=await snapshot();
      // Layout sizes are fractional (48 can read back as 48.0000038), so only width and height get a 0.005px tolerance.
      const same={...before,w:expect.closeTo(before.w,2),h:expect.closeTo(before.h,2)};
      await control.hover({timeout:2000});
      expect(await snapshot()).toEqual(same);
      await page.mouse.move(0,0);expect(await snapshot()).toEqual(same);
      checked++;
    }
    return checked;
  };
  expect(await sweep(page.locator('body'))).toBeGreaterThan(30);
  await page.locator('#p-leg .cut-visual').click();
  const detail=page.getByRole('dialog',{name:'Mutton leg piece'});
  expect(await sweep(detail)).toBeGreaterThan(1);
  await page.getByRole('button',{name:'Close cut details'}).click();
  await page.locator('#p-leg .add').click();
  await page.getByRole('button',{name:'Review request'}).click();
  const basket=page.getByRole('dialog',{name:'Your request'});
  expect(await sweep(basket)).toBeGreaterThan(5);
});
