import {test,expect} from '@playwright/test';
// E10: every product photo on the counter, at both sizes, is served as a real, in-budget WebP.
test('every product card photo and its 800 px detail photo loads as WebP within budget',async({page,request})=>{
  await page.goto('/');
  // Below-first-view thumbnails are released after the first frame; wait for every one to have a source.
  await expect(page.locator('img[data-product-photo]:not([src])')).toHaveCount(0);
  const srcs=await page.locator('img[data-product-photo]').evaluateAll(els=>els.map(el=>(el as HTMLImageElement).getAttribute('src')||''));
  expect(srcs.length).toBe(18);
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

// Sets and representative images: the whole subject stays visible, with its own description, in every place.
const own=[
  {id:'liver-set',name:'Liver set',label:'Product photo',slug:'mutton-liver-set',alt:'Raw mutton liver set with liver and lungs'},
  {id:'boti',name:'Boti set',label:'Representative image',slug:'mutton-boti-set-representative',alt:'Raw mutton boti set with tripe and intestines, representative image',local:'Stomach and intestines'},
  {id:'brain',name:'Brain',label:'Representative image',slug:'mutton-brain-representative',alt:'Raw mutton brain, representative image'},
  {id:'boneless-chicken',name:'Boneless chicken',label:'Representative image',slug:'boneless-chicken-representative',alt:'Raw boneless chicken pieces, representative image'},
];
for(const width of [390,1440])test('sets and representative images show their own picture from card to WhatsApp request at '+width+'px',async({page,context})=>{
  await context.route('https://wa.me/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<title>WhatsApp stub</title>'}));
  await page.setViewportSize({width,height:844});
  await page.goto('/');
  const sheet=page.getByRole('dialog');
  const loaded=(img:import('@playwright/test').Locator)=>expect.poll(()=>img.evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>0?i.currentSrc:''),{timeout:15_000});
  for(const {id,name,label,slug,alt,local} of own){
    const card=page.locator('[data-product="'+id+'"]');
    await expect(card.locator('.cut-mark')).toHaveCount(0);
    const thumb=card.locator('img[data-product-photo]');
    await thumb.scrollIntoViewIfNeeded();
    await loaded(thumb).toMatch(new RegExp('/'+slug+'[-.]'));
    await expect(thumb).toHaveCSS('object-fit','contain'); // nothing is cropped away
    await card.getByRole('button',{name:'View '+name+' — '+label,exact:true}).click();
    const detail=sheet.getByRole('img',{name:alt,exact:true});
    await loaded(detail).toMatch(new RegExp('/'+slug+'-800\\.webp$'));
    expect(await detail.evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBe(800);
    await expect(detail).toHaveCSS('object-fit','contain');
    await expect(sheet.getByText('Representative image. Actual cuts and set contents can vary. Ask the shop.')).toBeVisible();
    if(local){await expect(card.locator('.local-cut-name')).toHaveText(local);await expect(sheet.locator('[data-role=detail-local]')).toHaveText(local);}
    await page.getByRole('button',{name:'Close cut details'}).click();
    await card.getByRole('button',{name:'Add '+name,exact:true}).click();
  }
  // Liver only keeps its separate photo.
  await expect(page.locator('[data-product="liver"] img[data-product-photo]')).toHaveAttribute('src','/art/products/batch-01/mutton-liver-320.webp');
  await page.getByRole('button',{name:/Review request/}).click();
  for(const {id,slug} of own)await loaded(sheet.locator('.line[data-product="'+id+'"] .line-art img')).toMatch(new RegExp('/'+slug+'[-.]'));
  const liver=sheet.locator('.line[data-product="liver-set"]');
  await liver.locator('[data-action="increase"]').click();
  await expect(liver.locator('output')).toHaveText(/2/);
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  const message=async()=>new URL((await sheet.getByRole('link',{name:'Continue with unpriced enquiry'}).getAttribute('href'))!).searchParams.get('text')!;
  expect(await message()).toMatch(/Liver set\n[\s\S]*Boti set \(Stomach and intestines\)\n {3}Quantity: 1 set\n[\s\S]*Brain\n[\s\S]*Boneless chicken\n/);
  await sheet.locator('.line[data-product="boti"]').getByRole('button',{name:/Remove/}).click();
  await expect(sheet.locator('.line')).toHaveCount(3);
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  expect(await message()).not.toContain('Boti set');
});
