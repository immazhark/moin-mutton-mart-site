import {test,expect} from '@playwright/test';

test('both storefront entry URLs receive identical bounded early resource hints',async({page,request})=>{
  const home=await request.get('/');
  const alias=await request.get('/index.html');
  expect(home.ok()).toBe(true);
  expect(alias.ok()).toBe(true);
  const hints=home.headers()['link'];
  expect(hints).toContain('</art/approved-hero.webp>; rel=preload; as=image');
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

test('trust emblem retains approved subtle motion and visible hero artwork',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const seal=page.locator('.approved-hero .hero-seal');
  await expect(seal).toBeVisible();
  expect(await seal.evaluate(el=>getComputedStyle(el).animationName)).toBe('seal-arrive');
  expect((await seal.boundingBox())?.width??0).toBeGreaterThanOrEqual(60);
  await expect(page.locator('.market-hero-photo img')).toBeVisible();
  await expect(page.getByRole('link',{name:'Explore cuts'})).toBeVisible();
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
  const decrease=sheet.getByRole('button',{name:'Decrease Mutton with bone',exact:true});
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
