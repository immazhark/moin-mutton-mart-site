import {test,expect} from '@playwright/test';

const photos=[
  {id:'mutton-bone',slug:'mutton-with-bone',originalBytes:18170},
  {id:'boneless',slug:'boneless-mutton',originalBytes:15050},
  {id:'leg',slug:'mutton-leg',originalBytes:9066},
  {id:'liver',slug:'mutton-liver',originalBytes:14396},
];

for(const density of [1.75,3]){
  test('approved thumbnails select an appropriate source at '+density+'x without affecting detail',async({browser,baseURL})=>{
    const context=await browser.newContext({baseURL,viewport:{width:390,height:844},deviceScaleFactor:density,isMobile:true,hasTouch:true});
    try{
      const page=await context.newPage();
      await page.goto('/');
      for(const {id,slug,originalBytes} of photos){
        const card=page.locator('[data-product="'+id+'"]');
        const thumb=card.locator('img[data-product-photo]');
        await expect(thumb).toHaveAttribute('src','/art/products/batch-01/'+slug+'-320.webp');
        await expect(thumb).toHaveAttribute('loading','lazy');
        await expect(thumb).toHaveAttribute('fetchpriority','low');
        await expect(thumb).toHaveAttribute('srcset',/192w,.*320w/);
        await thumb.scrollIntoViewIfNeeded();
        await expect.poll(()=>thumb.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0?new URL(img.currentSrc).pathname:'')).toMatch(density<2?/^\/_astro\/.*\.webp$/:new RegExp('/'+slug+'-320\\.webp$'));
        const selected=await thumb.evaluate((img:HTMLImageElement)=>img.currentSrc);
        if(density<2){
          const response=await page.request.get(selected);
          expect(response.ok()).toBe(true);
          expect((await response.body()).length).toBeLessThan(originalBytes);
        }
        await card.locator('.cut-visual').click();
        const detail=page.getByRole('dialog').locator('.detail-art img');
        await expect(detail).not.toHaveAttribute('srcset',/.+/);
        await expect(detail).not.toHaveAttribute('sizes',/.+/);
        await expect(detail).toHaveAttribute('src','/art/products/batch-01/'+slug+'-800.webp');
        await expect.poll(()=>detail.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth===800?new URL(img.currentSrc).pathname:'')).toBe('/art/products/batch-01/'+slug+'-800.webp');
        await page.getByRole('button',{name:'Close cut details'}).click();
      }
    }finally{await context.close();}
  });
}
