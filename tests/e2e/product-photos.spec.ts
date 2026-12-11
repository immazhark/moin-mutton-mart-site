import {test,expect} from '@playwright/test';
// E10: every product photo on the counter, at both sizes, is served as a real, in-budget WebP.
test('every product card photo and its 800 px detail photo loads as WebP within budget',async({page,request})=>{
  await page.goto('/');
  // Below-first-view thumbnails are released after the first frame; wait for every one to have a source.
  await expect(page.locator('img[data-product-photo]:not([src])')).toHaveCount(0);
  const srcs=await page.locator('img[data-product-photo]').evaluateAll(els=>els.map(el=>(el as HTMLImageElement).getAttribute('src')||''));
  expect(srcs.length).toBe(13);
  for(const src of srcs){
    for(const url of [src,src.replace('-320.webp','-800.webp')]){
      const r=await request.get(url);
      expect(r.status(),url).toBe(200);
      expect(r.headers()['content-type'],url).toContain('image/webp');
      const bytes=(await r.body()).length;
      expect(bytes,url).toBeGreaterThan(1000);
      expect(bytes,url).toBeLessThan(90_000);
    }
  }
});
