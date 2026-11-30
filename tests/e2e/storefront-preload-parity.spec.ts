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
