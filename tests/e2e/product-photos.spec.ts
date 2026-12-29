import {test,expect} from '@playwright/test';
// E10: every product photo on the counter, at both sizes, is served as a real, in-budget WebP.
test('every product card photo and its 800 px detail photo loads as WebP within budget',async({page,request})=>{
  await page.goto('/');
  // Below-first-view thumbnails are released after the first frame; wait for every one to have a source.
  await expect(page.locator('img[data-product-photo]:not([src])')).toHaveCount(0);
  const srcs=await page.locator('img[data-product-photo]').evaluateAll(els=>els.map(el=>(el as HTMLImageElement).getAttribute('src')||''));
  expect(srcs.length).toBe(16);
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

for(const width of [390,1440])test('liver set and boti set show their own photo from card to WhatsApp request at '+width+'px',async({page,context})=>{
  await context.route('https://wa.me/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<title>WhatsApp stub</title>'}));
  await page.setViewportSize({width,height:844});
  await page.goto('/');
  const sheet=page.getByRole('dialog');
  const sets=[
    {id:'liver-set',name:'Liver set',alt:'Raw mutton liver set with liver and lungs'},
    {id:'boti',name:'Boti set',alt:'Raw mutton boti set with tripe and intestines'},
  ];
  const own=(id:string)=>new RegExp(id==='boti'?'mutton-boti-set':'mutton-liver-set');
  const loaded=(img:import('@playwright/test').Locator)=>expect.poll(()=>img.evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>0?i.currentSrc:''),{timeout:15_000});
  for(const {id,name,alt} of sets){
    const card=page.locator('[data-product="'+id+'"]');
    await expect(card.locator('.cut-mark')).toHaveCount(0);
    const thumb=card.locator('img[data-product-photo]');
    await thumb.scrollIntoViewIfNeeded();
    await loaded(thumb).toMatch(own(id));
    await expect(thumb).toHaveCSS('object-fit','contain'); // the whole set stays visible
    await card.getByRole('button',{name:'View '+name+' — Product photo',exact:true}).click();
    const detail=sheet.getByRole('img',{name:alt,exact:true});
    await loaded(detail).toMatch(own(id));
    expect(await detail.evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBe(800);
    await expect(detail).toHaveCSS('object-fit','contain');
    await page.getByRole('button',{name:'Close cut details'}).click();
    await card.getByRole('button',{name:'Add '+name,exact:true}).click();
  }
  // Liver only keeps its separate photo.
  await expect(page.locator('[data-product="liver"] img[data-product-photo]')).toHaveAttribute('src','/art/products/batch-01/mutton-liver-320.webp');
  await page.getByRole('button',{name:/Review request/}).click();
  for(const {id} of sets)await loaded(sheet.locator('.line[data-product="'+id+'"] .line-art img')).toMatch(own(id));
  const liver=sheet.locator('.line[data-product="liver-set"]');
  await liver.locator('[data-action="increase"]').click();
  await expect(liver.locator('output')).toHaveText(/2/);
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  const message=async()=>new URL((await sheet.getByRole('link',{name:'Continue with unpriced enquiry'}).getAttribute('href'))!).searchParams.get('text')!;
  expect(await message()).toMatch(/Liver set[\s\S]*Boti set/);
  await sheet.locator('.line[data-product="boti"]').getByRole('button',{name:/Remove/}).click();
  await expect(sheet.locator('.line')).toHaveCount(1);
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  expect(await message()).not.toContain('Boti set');
});
