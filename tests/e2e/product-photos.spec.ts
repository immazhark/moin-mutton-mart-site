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
  {id:'liver-set',name:'Liver set',label:'Product photo',slug:'mutton-liver-set',alt:'Raw mutton liver set with liver and lungs',local:'Liver, heart, lungs and spleen'},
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
    await expect(sheet.getByText('Representative image. Appearance and proportions may vary. Ask the shop to confirm availability.')).toBeVisible();
    if(local){await expect(card.locator('.local-cut-name')).toHaveText(local);await expect(sheet.locator('[data-role=detail-local]')).toHaveText(local);}
    await page.getByRole('button',{name:'Close cut details'}).click();
    await card.getByRole('button',{name:'Add '+name,exact:true}).click();
  }
  // Liver only keeps its separate photo.
  await expect(page.locator('[data-product="liver"] img[data-product-photo]')).toHaveAttribute('src','/art/products/batch-01/mutton-liver-320.webp');
  await page.getByRole('button',{name:/Review request/}).click();
  for(const {id,slug} of own)await loaded(sheet.locator('.line[data-product="'+id+'"] .line-art img')).toMatch(new RegExp('/'+slug+'[-.]'));
  const liver=sheet.locator('.line[data-product="liver-set"]');
  await expect(liver.locator('h3')).toHaveText('Liver set (Liver, heart, lungs and spleen)');
  await liver.locator('[data-action="increase"]').click();
  await expect(liver.locator('output')).toHaveText(/2/);
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  const message=async()=>new URL((await sheet.getByRole('link',{name:'Continue with unpriced enquiry'}).getAttribute('href'))!).searchParams.get('text')!;
  expect(await message()).toMatch(/Liver set \(Liver, heart, lungs and spleen\)\n[\s\S]*Boti set \(Stomach and intestines\)\n {3}Quantity: 1 set\n[\s\S]*Brain\n[\s\S]*Boneless chicken\n/);
  await sheet.locator('.line[data-product="boti"]').getByRole('button',{name:/Remove/}).click();
  await expect(sheet.locator('.line')).toHaveCount(3);
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  expect(await message()).not.toContain('Boti set');
});

// The owner fixed what the two sets hold (9 and 30 December 2026): only the look may vary, never the contents.
for(const path of ['/','/cuts/'])test('no text on '+path+' says that the contents of a set vary',async({page})=>{
  await page.goto(path);
  await expect(page.locator('body')).not.toContainText(/contents\s+(can|may|might|could)?\s*(vary|change|differ)/i);
  await expect(page.locator('body')).toContainText('Liver, heart, lungs and spleen');
});

// Plain text for everyone, not only in the picture's accessible name, and never at the cost of the card.
test('the three temporary pictures, and no others, are labelled in plain text on their cards',async({page})=>{
  await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
  const labelled=page.locator('.product-card').filter({has:page.getByText('Representative image',{exact:true})});
  expect(await labelled.evaluateAll(cards=>cards.map(c=>(c as HTMLElement).dataset.product))).toEqual(['boti','brain','boneless-chicken']);
  const measure=()=>page.evaluate(()=>['boti','brain','boneless-chicken'].map(id=>{
    const card=document.querySelector<HTMLElement>('#p-'+id)!,note=card.querySelector('.image-note')!,box=card.getBoundingClientRect(),range=document.createRange();
    range.selectNodeContents(note);
    const lines=[...range.getClientRects()],[text]=lines,frame=(c:Element)=>{const r=c.querySelector('.cut-visual')!.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height);};
    const area=(e:Element)=>{const r=document.createRange();r.selectNodeContents(e);return (e.matches('.cut-visual,.add,.stepper')?e:r).getBoundingClientRect();}; // text by its own rectangle, without the padding around it
    const touched=[...card.querySelectorAll('.cut-visual,h3,.local-cut-name,.unit-hint,.rate,.add,.stepper')].filter(e=>{const r=area(e);return r.width>0&&r.left<text.right&&r.right>text.left&&r.top<text.bottom-1&&r.bottom>text.top+1;}).map(e=>e.className||e.tagName);
    return {id,height:box.height,ok:{lines:lines.length,underPicture:innerWidth>=900||Math.abs(text.left-area(card.querySelector('.cut-visual')!).left)<=1,inside:text.left>=box.left&&text.right<=box.right&&text.bottom<=box.bottom,touched,sameFrame:frame(card)===frame(card.parentElement!.querySelector('.product-card:not(:has(.image-note))')!)}};
  }));
  const good={lines:1,underPicture:true,inside:true,touched:[],sameFrame:true};
  const sizes=[[320,''],[344,''],[360,''],[390,''],[412,''],[430,''],[650,''],[768,''],[900,''],[1024,''],[1280,''],[1440,''],[1816,''],[320,'200%'],[390,'200%']] as const;
  const everySize=async()=>{
    const cards=[];
    for(const [width,size] of sizes){
      await page.setViewportSize({width,height:900});
      await page.evaluate(size=>{document.documentElement.style.fontSize=size;},size);
      cards.push(...(await measure()).map(card=>({...card,size,where:card.id+' at '+width+'px '+size})));
    }
    return cards;
  };
  const plain=await everySize();
  for(const id of ['boti','brain','boneless-chicken'])await page.locator('#p-'+id+' .add').click();
  await expect(page.locator('.product-card[data-selected=true]')).toHaveCount(3);
  const chosen=await everySize();
  for(const [i,card] of plain.entries()){
    expect(card.ok,card.where).toEqual(good);
    expect(chosen[i].ok,card.where+', selected').toEqual(good);
    if(!card.size)expect(chosen[i].height-card.height,card.where+', growth').toBeLessThanOrEqual(20);
  }
});
