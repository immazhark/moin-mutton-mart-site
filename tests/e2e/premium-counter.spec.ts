import {test,expect} from '@playwright/test';

for(const width of [360,390,768,1280,1920,3840]){
  test('visual commerce counter at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:width===3840?2160:844});
    await page.goto('/');
    await expect(page.getByRole('heading',{name:'Choose your cuts'})).toBeVisible();
    await expect(page.locator('.product-card')).toHaveCount(18);
    const hero=page.locator('.market-hero');
    await expect(hero).toBeInViewport();
    await expect(hero.getByRole('link',{name:'Explore cuts'})).toBeInViewport();
    await expect(hero.locator('img')).toBeVisible();
    expect(await hero.locator('img').evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
    const marks=page.locator('.approved-categories .approved-category-mark');
    await expect(marks).toHaveCount(3);
    for(const mark of await marks.all()){
      await expect(mark).toHaveAttribute('aria-hidden','true');
      await expect(mark).toHaveAttribute('focusable','false');
      const path=mark.locator('path');
      await expect(path).toHaveAttribute('stroke','currentColor');
      await expect(path).toHaveCSS('stroke-width','0.65px');
      expect(await path.evaluate(el=>getComputedStyle(el).stroke===getComputedStyle(el).fill)).toBe(true);
      expect(await path.evaluate((el:SVGGraphicsElement)=>el.getBBox().width)).toBeGreaterThan(20);
    }
    const categories=page.getByRole('group',{name:'Categories'});
    await expect(categories).toHaveCSS('display','grid');
    const chicken=categories.getByRole('button',{name:'Chicken',exact:true});
    // The refined mobile tiles are 76px, with the actual touch geometry still guarded.
    await expect(chicken).toHaveCSS('min-height',width<640?'76px':'58px');
    for(const tile of await categories.getByRole('button').all()){
      const bounds=await tile.boundingBox();
      expect(bounds!.width).toBeGreaterThanOrEqual(44);
      expect(bounds!.height).toBeGreaterThanOrEqual(44);
    }
    await expect(chicken).toHaveCSS('border-radius','13px');
    await expect(chicken).toHaveCSS('background-color','rgb(251, 239, 215)');
    await expect(chicken.locator('.category-visual')).toHaveCSS('width',width<640?'52px':'45px');
    await expect(page.locator('.categories')).toBeInViewport();
    await expect(hero.getByText('Cooking inspiration')).toBeVisible();
    // The approved hero is the only hero variant. Keep the actual winning styles
    // and both photo treatments when pruning superseded legacy declarations.
    await expect(hero).toHaveCSS('background-color','rgb(35, 27, 15)');
    await expect(hero.locator('img')).toHaveCSS('object-fit',width<640?'cover':'contain');
    await expect(hero.locator('.market-cta')).toHaveCSS('background-color','rgb(237, 203, 143)');
    await expect(hero.locator('.hero-seal')).toHaveCSS('width',width<640?'64px':'84px');
    await expect(hero.locator('.hero-seal')).toHaveCSS('transform','none');
    if(width===390||width===1280){
      const screenshot=await page.screenshot({type:'jpeg',quality:55,animations:'disabled'});
      await test.info().attach('storefront-'+width,{body:screenshot,contentType:'image/jpeg'});
      console.log('MOIN_HERO_CASCADE_'+width+' '+screenshot.toString('base64'));
    }
    // Guard the final search and chapter cascade while removing superseded rules.
    const search=page.locator('.app-search .search');
    await expect(search).toHaveCSS('min-height','44px');
    await expect(search).toHaveCSS('background-color','rgb(255, 247, 232)');
    await expect(search).toHaveCSS('border-radius','999px');
    const shopHead=page.locator('.shop-head');
    await expect(shopHead).toHaveCSS('flex-direction','column');
    await expect(shopHead).toHaveCSS('align-items','stretch');
    await expect(shopHead).toHaveCSS('gap','2px');
    await expect(shopHead.locator('.status')).toHaveCSS('text-align','left');
    for(const chapter of await page.locator('.counter-chapter').all()){
      await expect(chapter).toHaveCSS('min-height','31px');
      await expect(chapter).toHaveCSS('padding','3px 0px');
      await expect(chapter.locator('.chapter-mark')).toHaveCSS('width','40px');
    }
    const grids=page.locator('.product-grid');
    for(const grid of await grids.all()){
      await expect(grid).toHaveCSS('display','grid');
      if(width<640)expect(await grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(1);
    }
    if(width>=1280){
      expect(await page.locator('[data-group="Mutton"] .product-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(3);
      expect(await page.locator('[data-group="Speciality cuts"] .product-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(4);
    }
    const first=page.locator('.product-card').first();
    const rate=first.locator('[data-role="rate"]');
    await expect(rate).toHaveText('Ask for today’s rate');
    await expect(rate).toHaveAttribute('data-kind','ask');
    await expect(rate).toHaveCSS('color','rgb(111, 90, 75)');
    await expect(rate).toHaveCSS('font-weight','500');
    await expect(first.locator('.unit-amount')).toHaveText('500 g');
    expect(await first.locator('.unit-amount').evaluate(el=>getComputedStyle(el).whiteSpace)).toBe('nowrap');
    await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeInViewport();
    const header=await page.locator('.site-header').boundingBox();
    expect(header?.height).toBeLessThan(100);
    const rect=await first.boundingBox();
    expect(rect?.height).toBeLessThan(265);
    // A compact photo-led hero now earns its space; retain immediate first-add access.
    await expect(page.locator('.product-card').nth(2).getByRole('heading')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.getByRole('button',{name:'Chicken',exact:true}).click();
    await expect(chicken).toHaveAttribute('aria-pressed','true');
    await expect(chicken).toHaveCSS('background-color','rgb(118, 29, 41)');
    await expect(chicken.locator('.approved-category-mark path')).toHaveCSS('stroke','rgb(243, 210, 150)');
    if(width===390||width===1280)console.log('MOIN_CATEGORY_SELECTED_'+width+' '+(await categories.screenshot({type:'jpeg',quality:85,animations:'disabled'})).toString('base64'));
    await expect(page.locator('.product-card:visible')).toHaveCount(3);
    await expect(page.locator('.counter-group:visible')).toHaveCount(1);
    await expect(page.locator('.counter-group:visible .group-title')).toHaveText('Chicken');
    await page.getByRole('button',{name:'All',exact:true}).click();
    await expect(page.locator('.product-card:visible')).toHaveCount(18);
    await expect(page.locator('.counter-group:visible')).toHaveCount(3);
  });
}
test('review readiness is explicit and immediately reset by edits',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog');
  const state=sheet.locator('[data-role="review-state"]');
  await expect(state).toHaveText('Review your selection');
  await sheet.getByRole('button',{name:'Check latest rates & availability'}).click();
  await expect(state).toHaveText('Ready to enquire');
  await expect(sheet.getByRole('link',{name:'Continue as unpriced enquiry'})).toBeVisible();
  await sheet.locator('.review-stage').scrollIntoViewIfNeeded();
  console.log('MOIN_REVIEW_QA_SCREENSHOT '+(await page.screenshot({type:'jpeg',quality:60})).toString('base64'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(sheet.locator('.ready-check')).toHaveCSS('animation-name','none');
  await sheet.getByLabel('Cut or preparation (optional)').fill('Small pieces');
  await expect(state).toHaveText('Review your selection');
  await expect(sheet.getByRole('link',{name:'Continue as unpriced enquiry'})).toHaveCount(0);
});

test('compact rows safely fall back with enlarged text at 390px',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const originalFont=await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize));
  await page.evaluate(()=>document.documentElement.style.setProperty('font-size','200%','important'));
  await expect.poll(()=>page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize))).toBeGreaterThanOrEqual(originalFont*2);
  await page.getByRole('button',{name:'Add Mutton leg piece',exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const increase=page.getByRole('button',{name:'Increase Mutton leg piece',exact:true});
  const bounds=await increase.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(44);
  expect(bounds?.height).toBeGreaterThanOrEqual(44);
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog');
  expect(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
});

test('quantity guide is useful with native disclosure and reduced motion',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844},reducedMotion:'reduce'});
  try{
    const page=await context.newPage();await page.goto('/');
    const guide=page.locator('.quantity-guide');
    await expect(guide.locator('.guide-copy')).not.toBeVisible();
    await guide.locator('summary').click();
    await expect(guide.locator('.guide-copy')).toBeVisible();
    await expect(guide.locator('.guide-chevron')).toHaveCSS('transition-duration','0s');
    await guide.locator('summary').click();
    await expect(guide.locator('.guide-copy')).not.toBeVisible();
  }finally{await context.close();}
});


test('themed counter, signature artwork and motion preserve direct shopping',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const original=Element.prototype.animate;
    const calls:string[]=[];
    Object.defineProperty(window,'__motionTestCalls',{value:calls});
    Element.prototype.animate=function(this:Element,...args:Parameters<typeof original>){
      if(this instanceof HTMLElement&&this.dataset.motionTarget)calls.push(this.dataset.motionTarget);
      return original.apply(this,args);
    };
  });
  await page.goto('/');
  await expect(page.locator('.hero-seal')).toBeVisible();
  // The primary hero artwork must paint at its final geometry, independent of motion preferences.
  await expect(page.locator('.approved-hero img')).toHaveCSS('animation-name','none');
  await expect(page.locator('.hero-seal')).toHaveCSS('animation-name','seal-arrive');
  await expect(page.locator('.counter-group[data-theme]')).toHaveCount(3);
  await expect(page.locator('.product-card .cut-visual')).toHaveCount(18);
  await expect(page.locator('.product-card .cut-visual .cut-mark')).toHaveCount(4);
  await expect(page.locator('.product-card .cut-visual img')).toHaveCount(14);
  await page.getByRole('button',{name:'Chicken',exact:true}).click();
  await expect(page.locator('.counter-group:visible')).toHaveAttribute('data-theme','chicken');
  await page.getByRole('button',{name:'All',exact:true}).click();
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await expect(page.getByRole('button',{name:'Increase Mutton with bone',exact:true})).toBeVisible();
  await expect(page.locator('[data-role="count"]')).toHaveText('1 item');
  const calls=()=>page.evaluate(()=>Reflect.get(window,'__motionTestCalls') as string[]);
  expect(await calls()).toContain('basket');
  expect(await calls()).toContain('category');
  await page.emulateMedia({reducedMotion:'reduce'});
  const before=(await calls()).length;
  await page.getByRole('button',{name:'Increase Mutton with bone',exact:true}).click();
  expect((await calls()).length).toBe(before);
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog').locator('.receipt-intro')).toHaveCount(3);
  await expect(page.getByRole('dialog').locator('.receipt-intro').first()).toBeVisible();
  await expect(page.getByRole('dialog').getByText('1 kg',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Check latest rates & availability'})).toBeVisible();
});


test('approved app shell: browse, open cut details, add and review through the dock',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const nav=page.getByRole('navigation',{name:'Shop navigation'});
  await expect(nav).toBeInViewport();
  await expect(nav.getByRole('link',{name:'Home'})).toBeVisible();
  await expect(nav.getByRole('button',{name:'Basket, 0 items'})).toBeDisabled();
  await nav.getByRole('link',{name:'Shop'}).click();
  await page.getByRole('button',{name:'View Mutton with bone — Concept illustration',exact:true}).click();
  const detail=page.getByRole('dialog',{name:'Mutton with bone'});
  await expect(detail).toBeVisible();
  await expect(detail.getByText('Ask for today’s rate')).toBeVisible();
  await expect(detail.getByRole('button',{name:'Add 500 g to basket'})).toBeEnabled();
  await detail.getByRole('button',{name:'Add 500 g to basket'}).click();
  await expect(detail).not.toBeVisible();
  await expect(nav.getByRole('button',{name:'Basket, 1 item'})).toBeEnabled();
  await nav.getByRole('button',{name:'Basket, 1 item'}).click();
  await expect(page.getByRole('dialog',{name:'Your request'})).toBeVisible();
  await expect(page.getByRole('dialog').getByText('500 g',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'Your request'})).not.toBeVisible();
});


test('approved dock and basket never overlap at enlarged text',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await page.goto('/');
  const original=await page.request.get('/art/approved-hero.webp');
  expect(original.ok()).toBe(true);
  const originalBytes=await original.body();
  expect(originalBytes.byteLength).toBeLessThanOrEqual(4096);
  await expect(page.locator('.market-hero img')).toHaveAttribute('src','/art/approved-hero.webp');
  const originalFont=await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize));
  await page.evaluate(()=>document.documentElement.style.setProperty('font-size','200%','important'));
  await expect.poll(()=>page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize))).toBeGreaterThanOrEqual(originalFont*2);
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  const basket=page.locator('.basket-bar'),dock=page.getByRole('navigation',{name:'Shop navigation'});
  const b=await basket.boundingBox(),d=await dock.boundingBox();
  expect(b&&d).toBeTruthy();
  expect(b!.y+b!.height).toBeLessThanOrEqual(d!.y+1);
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog',{name:'Your request'}).locator('.line-art')).toBeVisible();
});

test('cut detail: direct quantity pills add the chosen amount, keep focus and respect the limit',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:'View Mutton with bone — Concept illustration',exact:true}).click();
  const detail=page.getByRole('dialog',{name:'Mutton with bone'});
  const pills=detail.getByRole('group',{name:'Choose quantity'}).getByRole('button');
  await expect(pills).toHaveText(['500 g','1 kg','1.5 kg','2 kg']);
  await expect(pills.first()).toHaveAttribute('aria-pressed','true');
  await pills.nth(2).focus();
  await page.keyboard.press('Enter');
  await expect(detail.getByRole('button',{name:'1.5 kg',exact:true})).toBeFocused();
  await expect(detail.getByRole('button',{name:'1.5 kg',exact:true})).toHaveAttribute('aria-pressed','true');
  await detail.getByRole('button',{name:'Add 1.5 kg to basket'}).click();
  await expect(detail).not.toBeVisible();
  await page.getByRole('navigation',{name:'Shop navigation'}).getByRole('button',{name:'Basket, 1 item'}).click();
  await expect(page.getByRole('dialog',{name:'Your request'}).getByText('1.5 kg',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Close',exact:true}).click();
  // Head has a maximum of 5 pieces: only four options fit at first, and none once the cap is reached.
  await page.getByRole('button',{name:'View Head — Product photo',exact:true}).click();
  const head=page.getByRole('dialog',{name:'Head'});
  await expect(head.getByRole('group',{name:'Choose quantity'}).getByRole('button')).toHaveCount(4);
});


test('restored browser history retains dock measurements and requires a fresh checkout check',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const dock=page.locator('.app-bottom');
  const measured=()=>page.evaluate(()=>parseFloat(document.documentElement.style.getPropertyValue('--app-bottom-height')));
  await expect.poll(measured).toBeGreaterThan(0);
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await expect.poll(async()=>Math.abs(await measured()-Math.ceil((await dock.boundingBox())!.height))).toBeLessThanOrEqual(1);
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await sheet.getByRole('button',{name:'Check latest rates & availability'}).click();
  await expect(sheet.getByRole('link',{name:'Continue as unpriced enquiry'})).toBeVisible();
  // Exercise the persisted lifecycle handlers deterministically. This is not a
  // claim about actual browser BFCache eligibility or physical-device behavior.
  await page.evaluate(()=>{
    window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
  });
  await expect(sheet.getByRole('link',{name:'Continue as unpriced enquiry'})).toHaveCount(0);
  await expect(sheet.getByRole('button',{name:'Check latest rates & availability'})).toBeVisible();
  await expect(sheet.getByText('500 g',{exact:true})).toBeVisible();
  await sheet.getByRole('button',{name:'Close',exact:true}).click();
  await expect(sheet).not.toBeVisible();
  await page.locator('.app-bottom .app-dock').evaluate(el=>(el as HTMLElement).style.setProperty('padding-top','40px','important'));
  await expect(page.locator('.app-bottom .app-dock')).toHaveCSS('padding-top','40px');
  await expect.poll(async()=>Math.abs(await measured()-Math.ceil((await dock.boundingBox())!.height))).toBeLessThanOrEqual(1);
});


test('secondary meal artwork remains readable and bounded without competing with the hero',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const hero=page.locator('.market-hero img');
  await expect(hero).toHaveAttribute('fetchpriority','high');
  const meal=page.getByRole('img',{name:'Illustrative bowl of biryani'});
  await expect(meal).toHaveAttribute('loading','lazy');
  await expect(meal).toHaveAttribute('fetchpriority','low');
  await meal.scrollIntoViewIfNeeded();
  await expect.poll(()=>meal.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0&&Math.abs(img.naturalWidth/img.naturalHeight-1.5)<0.03)).toBe(true);
  // naturalWidth is density-corrected; verify the downloaded bitmap separately.
  const selected=await meal.evaluate(async (img:HTMLImageElement)=>{
    const source=img.currentSrc;
    const candidate=img.srcset.split(',').map(value=>value.trim().split(/\s+/)).find(([url])=>new URL(url,document.baseURI).href===source);
    const bitmap=await createImageBitmap(await (await fetch(source)).blob());
    try{return {candidate:Number(candidate?.[1]?.replace('w','')),width:bitmap.width,height:bitmap.height};}
    finally{bitmap.close();}
  });
  expect([240,360,480,720]).toContain(selected.candidate);
  expect(selected.width).toBe(selected.candidate);
  expect(Math.abs(selected.width/selected.height-1.5)).toBeLessThan(0.03);
  const source=await meal.evaluate((img:HTMLImageElement)=>img.currentSrc);
  const response=await page.request.get(source);
  expect(response.ok()).toBe(true);
  expect((await response.body()).byteLength).toBeLessThanOrEqual(23000);
  await expect(page.locator('.market-banner figcaption')).toHaveText('Cooking inspiration');
});


test('quantity controls retain DOM identity and keyboard focus during catalogue refresh',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByText('Live rates unavailable · ask the shop')).toBeVisible();
  await page.getByRole('button',{name:'View Mutton with bone — Concept illustration',exact:true}).click();
  const detail=page.getByRole('dialog',{name:'Mutton with bone'});
  const quantity=detail.getByRole('button',{name:'1 kg',exact:true});
  await quantity.click();
  await expect(quantity).toBeFocused();
  await quantity.evaluate(el=>el.setAttribute('data-regression-identity','retained'));
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await expect(page.getByText('Live rates unavailable · ask the shop')).toBeVisible();
  await expect(quantity).toHaveAttribute('data-regression-identity','retained');
  await expect(quantity).toBeFocused();
  await expect(quantity).toHaveAttribute('aria-pressed','true');
  await expect(detail.getByRole('button',{name:'Add 1 kg to basket'})).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(detail).not.toBeVisible();
  await expect(page.getByRole('button',{name:'View Mutton with bone — Concept illustration',exact:true})).toBeFocused();
});

test('local cut vocabulary finds the existing catalogue without changing product identities',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const search=page.getByRole('searchbox',{name:'Search the range'});
  for(const [query,ids] of [
    ['  KALEJI  ',['liver','liver-set']],
    ['kaleji set',['liver-set']],
    ['gurda',['kidney']],
    ['bheja',['brain']],
    ['maghaz',['brain']],
    ['trotters',['paya']],
    
    ['bone-in mutton',['mutton-bone']],
    ['boneless',['boneless','boneless-chicken']],
    ['fish',[]]
  ] as const){
    await search.fill(query);
    await expect.poll(()=>page.locator('.product-card:visible').evaluateAll(cards=>cards.map(card=>card.getAttribute('data-product')))).toEqual([...ids]);
  }
  await search.fill('');
  await expect(page.locator('.product-card:visible')).toHaveCount(18);
  await page.getByRole('button',{name:'Chicken',exact:true}).click();
  await search.fill('kaleji');
  await expect(page.locator('.product-card:visible')).toHaveCount(0);
  await search.fill('skinless');
  await expect(page.locator('.product-card:visible')).toHaveCount(1);
  await expect(page.getByRole('heading',{name:'Skinless chicken',exact:true})).toBeVisible();
});

test('search and category filters announce result counts and actionable empty states',async({page})=>{
  await page.goto('/');
  const search=page.getByRole('searchbox',{name:'Search the range'});
  const status=page.locator('[data-role="filter-status"]');
  await expect(status).toHaveAttribute('role','status');
  await expect(status).toHaveText('18 cuts in All categories.');
  await search.fill('kaleji');
  await expect(status).toHaveText('2 cuts in All categories.');
  await page.getByRole('button',{name:'Chicken',exact:true}).click();
  await expect(status).toHaveText('0 cuts in Chicken.');
  await expect(page.locator('[data-role="no-results"]')).toContainText('clear your search or choose All');
  await search.fill('skinless');
  await expect(status).toHaveText('1 cut in Chicken.');
  await expect(page.locator('[data-role="no-results"]')).toBeHidden();
  await expect(search).toHaveAttribute('maxlength','80');
  await page.getByRole('link',{name:'Quick order',exact:true}).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(status).toHaveText('18 cuts in All categories.');
});

test('desktop secondary meal artwork reduces delivered bytes while retaining responsive bitmap geometry',async({page})=>{
  await page.setViewportSize({width:1280,height:844});
  await page.goto('/');
  const meal=page.getByRole('img',{name:'Illustrative bowl of biryani'});
  await meal.scrollIntoViewIfNeeded();
  await expect.poll(()=>meal.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  // Measure the exact 480px candidate identified by the desktop lab; do not
  // confuse the browser's density-corrected naturalWidth with bitmap size.
  const candidate=await meal.evaluate((img:HTMLImageElement)=>{
    const entry=img.srcset.split(',').map(value=>value.trim().split(/\s+/)).find(([,width])=>width==='480w');
    return entry?new URL(entry[0],document.baseURI).href:null;
  });
  expect(candidate).toBeTruthy();
  const response=await page.request.get(candidate!);
  expect(response.ok()).toBe(true);
  const bytes=(await response.body()).byteLength;
  expect(bytes).toBeLessThanOrEqual(21000);
  const size=await page.evaluate(async url=>{
    const bitmap=await createImageBitmap(await (await fetch(url)).blob());
    try{return {width:bitmap.width,height:bitmap.height};}finally{bitmap.close();}
  },candidate!);
  expect(size).toEqual({width:480,height:320});
  await expect(meal).toHaveAttribute('loading','lazy');
  await expect(meal).toHaveAttribute('fetchpriority','low');
  await expect(page.locator('.market-banner figcaption')).toHaveText('Cooking inspiration');
  await expect(page.locator('.market-banner')).toBeInViewport();
  console.log('MOIN_MEAL_480_BYTES '+bytes);
  const capture=async(width:number)=>{
    const screenshot=await page.locator('.market-banner').screenshot({type:'png',animations:'disabled'});
    await test.info().attach('meal-banner-'+width,{body:screenshot,contentType:'image/png'});
    console.log('MOIN_MEAL_BANNER_'+width+' '+screenshot.toString('base64'));
  };
  await capture(1280);
  await page.setViewportSize({width:390,height:844});
  await meal.scrollIntoViewIfNeeded();
  await expect.poll(()=>meal.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  await capture(390);
});


test('confirmed photographs use exact bilingual identities, lazy thumbnails and on-demand details',async({page})=>{
  const details:string[]=[];
  const extraRequests:string[]=[];
  page.on('request',request=>{if(request.url().endsWith('-800.webp'))details.push(request.url());if(/\/(chicken-gizzards|chicken-leg-pieces)-320\.webp$/.test(request.url()))extraRequests.push(request.url());});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
  await page.waitForLoadState('networkidle');
  const gallery=page.locator('details[data-role="photo-range"]');
  await expect(gallery).not.toHaveAttribute('open','');
  await expect(gallery.locator('img')).toHaveCount(0);
  expect(extraRequests).toEqual([]);
  for(const [id,slug,local] of [['boneless','boneless-mutton','Baghair Haddi'],['leg','mutton-leg','Raan'],['liver','mutton-liver','Kaleji']]){
    const card=page.locator('[data-product="'+id+'"]');
    await expect(card.locator('.local-cut-name')).toHaveText(local);
    const image=card.locator('img[data-product-photo]');
    await expect(image).toHaveAttribute('src','/art/products/batch-01/'+slug+'-320.webp');
    await expect(image).toHaveAttribute('loading','lazy');
    await expect(image).toHaveAttribute('fetchpriority','low');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0?new URL(img.currentSrc).pathname:'')).toMatch(/(?:^\/_astro\/|\/art\/products\/batch-01\/)[^/]+\.webp$/);
  }
  expect(details).toEqual([]);
  await page.getByRole('button',{name:'View Boneless mutton — Product photo',exact:true}).click();
  const detail=page.getByRole('dialog');
  await expect(detail.locator('[data-role="detail-local"]')).toHaveText('Baghair Haddi');
  await expect(detail.locator('.detail-art img')).toHaveAttribute('src','/art/products/batch-01/boneless-mutton-800.webp');
  await expect.poll(()=>detail.locator('.detail-art img').evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth===800)).toBe(true);
  await detail.getByRole('button',{name:'Close cut details'}).click();
  const search=page.getByRole('searchbox',{name:'Search the range'});
  await search.fill('Baghair Haddi');
  await expect(page.locator('.product-card:visible')).toHaveCount(1);
  await search.fill('Dasti');
  await expect(page.locator('.product-card:visible')).toHaveCount(1);
  await expect(page.locator('.product-card:visible')).toHaveAttribute('data-product','shoulder');
  await expect(page.locator('[data-role="photo-range"] li:visible')).toHaveCount(0);
  await search.fill('Gizzard');
  await expect(page.locator('.product-card:visible')).toHaveCount(0);
  await expect(page.locator('[data-role="photo-range"] li:visible')).toHaveCount(1);
  await expect(gallery).toHaveAttribute('open','');
  const gizzards=gallery.getByRole('link',{name:/Chicken Gizzards/});
  await expect(gizzards).toHaveAttribute('href','/art/products/batch-01/chicken-gizzards-800.webp');
  await expect.poll(()=>gizzards.locator('img').evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth===320)).toBe(true);
  await expect(page.locator('[data-role="no-results"]')).toBeHidden();
  await search.fill('');
  await expect(page.locator('.product-card:visible')).toHaveCount(18);
  await expect(page.locator('[data-role="photo-range"] li:visible')).toHaveCount(2);
  await expect(page.locator('[data-role="photo-range"] button')).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Ask about additional cuts',exact:true})).toBeVisible();
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:844});
    await expect(page.locator('[data-role="photo-range"]')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-role="photo-range"]').scrollIntoViewIfNeeded();
  const screenshot=await page.screenshot({type:'jpeg',quality:65,animations:'disabled'});
  await test.info().attach('confirmed-photo-range-390',{body:screenshot,contentType:'image/jpeg'});
  console.log('MOIN_PHOTO_RANGE_390 '+screenshot.toString('base64'));
});


test('additional photo range remains keyboard accessible with JavaScript disabled',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  try{
    const page=await context.newPage();await page.goto('/');
    const gallery=page.locator('details[data-role="photo-range"]');
    const summary=gallery.locator('summary');await summary.focus();await page.keyboard.press('Enter');
    await expect(gallery).toHaveAttribute('open','');
    const links=gallery.locator('li a');await expect(links).toHaveCount(2);
    for(const link of await links.all()){
      await expect(link).toBeVisible();
      const path=await link.getAttribute('href');expect(path).toMatch(/^\/art\/products\/batch-01\/[a-z-]+-800\.webp$/);
      const response=await page.request.get(path!);expect(response.ok()).toBe(true);
    }
    await expect(gallery.getByRole('link',{name:'Ask about additional cuts',exact:true})).toBeVisible();
  }finally{await context.close();}
});
