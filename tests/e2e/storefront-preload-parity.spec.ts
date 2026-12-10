import {test,expect} from '@playwright/test';

test('both storefront entry URLs receive identical bounded early resource hints',async({page,request})=>{
  const home=await request.get('/');
  const alias=await request.get('/index.html');
  expect(home.ok()).toBe(true);
  expect(alias.ok()).toBe(true);
  const hints=home.headers()['link'];
  expect(hints).toContain('</fonts/fraunces.woff2>; rel=preload; as=font');
  expect(hints).toMatch(/<\/_astro\/[^>]+\.css>; rel=preload; as=style/);
  expect(alias.headers()['link']).toBe(hints);
  await page.goto('/index.html');
  const actual=await page.locator('head link[rel="stylesheet"]').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
  // The controller may add a deferred dialog stylesheet after document parsing.
  const initial=(await alias.text()).match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??'';
  const cssHints=[...hints.matchAll(/<([^>]+)>; rel=preload; as=style/g)].map(match=>match[1]);
  expect(cssHints.length).toBeGreaterThan(0);
  for(const href of cssHints){
    expect(initial).toContain(href);
    expect(actual).toContain(href);
  }
  expect((await request.get('/privacy/')).headers()['link']).toBeUndefined();
  expect((await request.get('/admin/')).headers()['link']).toBeUndefined();
});

test('hero keeps its decorative motion and primary action visible',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  expect(await page.locator('.hero-star').evaluate(el=>getComputedStyle(el).animationName)).toBe('spin');
  await expect(page.locator('.hero-star')).toHaveAttribute('class','hero-star');
  await expect(page.getByRole('link',{name:'Start your order'})).toBeVisible();
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await page.locator('.hero-star').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});


test('review and cut detail reuse existing local glyphs without changing accessible controls',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:'View Mutton with bone — Concept illustration',exact:true}).click();
  const detail=page.getByRole('dialog',{name:'Mutton with bone'});
  const add=detail.getByRole('button',{name:'Add 500 g to basket'});
  await expect(add.locator('svg use')).toHaveAttribute('href','#moin-g-plus');
  expect(await add.locator('svg use').evaluate((el:SVGGraphicsElement)=>el.getBBox().width)).toBeGreaterThan(0);
  await add.click();
  const review=page.getByRole('button',{name:'Review request'});
  await expect(review.locator('svg use')).toHaveAttribute('href','#moin-g-chevron');
  await review.click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  const increase=sheet.getByRole('button',{name:'Increase Mutton with bone',exact:true});
  const decrease=sheet.getByRole('button',{name:'Reduce Mutton with bone',exact:true});
  await expect(increase.locator('svg use')).toHaveAttribute('href','#moin-g-plus');
  await expect(decrease.locator('svg use')).toHaveAttribute('href','#moin-g-minus');
  for(const control of [increase,decrease]){
    expect(await control.locator('svg use').evaluate((el:SVGGraphicsElement)=>el.getBBox().width)).toBeGreaterThan(0);
  }
  await increase.click();
  await expect(sheet.getByText('1 kg',{exact:true})).toBeVisible();
  await decrease.click();
  await expect(sheet.getByText('500 g',{exact:true})).toBeVisible();
});

test('storefront preserves the hero hint and native controller scheduling and ordering initialization',async({browser,request})=>{
  for(const path of ['/','/index.html']){
    const response=await request.get(path);
    const html=await response.text();
    const context=await browser.newContext({viewport:{width:390,height:844}});
    try{
      const page=await context.newPage();
      const scripts=await page.evaluate(markup=>Array.from(new DOMParser().parseFromString(markup,'text/html').querySelectorAll<HTMLScriptElement>('script[type="module"][src]'),el=>({src:el.getAttribute('src'),priority:el.getAttribute('fetchpriority'),async:el.hasAttribute('async')})),html);
      const controllers=scripts.filter(s=>s.src?.startsWith('/_astro/Counter.astro_astro_type_script_'));
      expect(controllers).toHaveLength(1);
      expect(controllers[0].priority).toBeNull();
      expect(controllers[0].async).toBe(false);
      const requests:string[]=[];
      page.on('request',req=>{if(new URL(req.url()).pathname===controllers[0].src)requests.push(req.url());});
      await page.goto(response.url());
      await expect(page.locator('head link[rel="preload"][as="font"]')).toHaveAttribute('href','/fonts/fraunces.woff2');
      const add=page.getByRole('button',{name:'Add Mutton with bone',exact:true});
      await expect(add).toBeEnabled();
      await add.click();
      await page.getByRole('button',{name:'Review request'}).click();
      const review=page.getByRole('dialog',{name:'Your request'});
      await expect(review).toBeVisible();
      await expect(review).toHaveCSS('background-color','rgb(255, 244, 225)');
      await review.getByRole('button',{name:'Close',exact:true}).click();
      await expect(review).not.toBeVisible();
      expect(requests).toHaveLength(1);
    }finally{await context.close();}
  }
  for(const path of ['/privacy/','/admin/','/404.html']){
    const html=await (await request.get(path)).text();
    expect(html).not.toContain('Counter.astro_astro_type_script_');
  }
});
