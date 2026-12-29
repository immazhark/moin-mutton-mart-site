import {test,expect,type Page} from '@playwright/test';

const open=async(page:Page,width:number)=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
  await page.locator('#atlas').scrollIntoViewIfNeeded();
  await expect(page.locator('.guide.live')).toBeVisible();
};
const title=(page:Page)=>page.locator('.cut.on h3');
const cut=(page:Page,name:RegExp)=>page.locator('#atlas .cut-list').getByRole('button',{name});

test('cut atlas pins a cut by click and keyboard and opens the existing product',async({page})=>{
  await open(page,390);
  await expect(title(page)).toHaveText('Hind leg Raan');
  await page.locator('.zone[data-cut=shoulder]').click();
  await expect(title(page)).toHaveText('Shoulder Dasti');
  await expect(cut(page,/Shoulder/)).toHaveAttribute('aria-pressed','true');
  await cut(page,/Neck/).focus();
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Neck Gardan');
  await expect(cut(page,/Shoulder/)).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#atlas .sr-only[role=status]')).toHaveText('Neck Gardan selected');
  await page.getByRole('link',{name:'View Gardan'}).click();
  await expect(page.getByRole('dialog')).toContainText('Mutton neck');
  await page.getByRole('button',{name:'Close cut details'}).click();
  // Learning about a cut never changes the basket.
  await expect(page.locator('[data-role=dock-count]')).toBeHidden();
});

test('every cut button shows its own panel, photo and action',async({page})=>{
  await open(page,390);
  const buttons=page.locator('#atlas .cut-list button');
  await expect(buttons).toHaveCount(15);
  for(const button of await buttons.all()){
    const id=await button.getAttribute('data-cut');
    await button.click();
    const panel=page.locator('.cut.on');
    await expect(panel).toHaveId('cut-'+id);
    await expect(panel).toHaveCount(1);
    const view=panel.locator('[data-view]');
    if(await view.count())await expect(page.locator('#p-'+await view.getAttribute('data-view'))).toHaveCount(1);
    else await expect(panel).toContainText('not on our list');
    const img=panel.locator('img');
    if(await img.count())await expect.poll(()=>img.evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBe(320);
  }
});

test('hover previews a cut without losing the pinned one or moving the page',async({page})=>{
  await open(page,1280);
  const height=()=>page.locator('#atlas').evaluate(e=>e.getBoundingClientRect().height);
  await cut(page,/Hind leg/).click();
  const before=await height();
  await page.locator('.zone[data-cut=ribs]').hover();
  await expect(title(page)).toHaveText('Rack and ribs Chanp');
  await expect(cut(page,/Rack and ribs/)).toHaveClass(/\bon\b/);
  await expect(cut(page,/Hind leg/)).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.names [data-cut=leg]')).toHaveCSS('fill','rgb(255, 255, 255)');
  expect(await height()).toBe(before);
  await page.locator('#atlas-title').hover();
  await expect(title(page)).toHaveText('Hind leg Raan');
});

test('choosing a dish marks the recommended cuts',async({page})=>{
  await open(page,390);
  await page.getByLabel('Cooking a dish?').selectOption('Nihari');
  await expect(page.locator('.dishes [role=status]')).toHaveText('Recommended: Shanks, Trotters, Neck (Gardan), Head (Siri).');
  await expect(page.locator('#atlas button.rec')).toHaveText([/Head/,/Neck/,/Shanks/,/Trotters/]);
  await expect(page.locator('.zone.rec')).toHaveCount(4);
  await page.getByLabel('Cooking a dish?').selectOption('');
  await expect(page.locator('#atlas .rec')).toHaveCount(0);
});

for(const width of [320,360,390,430,768,1280])test(`cut atlas fits ${width}px with full-size controls and its reserved height`,async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
  const height=()=>page.locator('#atlas').evaluate(e=>e.getBoundingClientRect().height);
  const reserved=await height();
  await page.locator('#atlas').scrollIntoViewIfNeeded();
  await expect(page.locator('.guide.live')).toBeVisible();
  expect(Math.abs(await height()-reserved)).toBeLessThanOrEqual(100);
  for(const control of await page.locator('#atlas :is(.cut-list button,select,.cut.on .cut-action)').all()){
    const box=(await control.boundingBox())!;
    expect(Math.min(box.height,box.width)).toBeGreaterThanOrEqual(44);
    expect(box.x+box.width).toBeLessThanOrEqual(width);
  }
  const goat=(await page.locator('.goat').boundingBox())!;
  expect(goat.width/goat.height).toBeCloseTo(546/486,1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('cut atlas loads only near the viewport, after the load event, within the CSS limit',async({page})=>{
  await page.setViewportSize({width:412,height:823});
  await page.goto('/',{waitUntil:'networkidle'});
  const guide=()=>page.evaluate(()=>performance.getEntriesByType('resource').find(e=>e.name.endsWith('/cuts/'))?.startTime??-1);
  expect(await guide()).toBe(-1);
  await page.locator('#atlas').scrollIntoViewIfNeeded();
  await expect(page.locator('.guide.live')).toBeVisible();
  expect(await guide()).toBeGreaterThan(await page.evaluate(()=>(performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).loadEventStart));
  // The page limit still holds with the atlas stylesheet added.
  const sheets=await page.locator('link[rel=stylesheet]').evaluateAll(nodes=>nodes.map(n=>(n as HTMLLinkElement).href));
  let bytes=0;for(const href of new Set(sheets))bytes+=(await (await page.request.get(href)).body()).byteLength;
  expect(bytes).toBeLessThanOrEqual(58700);
});

test('without JavaScript the section links to a complete cut guide',async({browser,baseURL})=>{
  const context=await browser.newContext({javaScriptEnabled:false,baseURL});
  const page=await context.newPage();
  await page.goto('/');
  await page.getByRole('link',{name:'See all cuts on one page'}).click();
  await expect(page.getByRole('heading',{level:1,name:'Know your cuts'})).toBeVisible();
  await expect(page.locator('.cut')).toHaveCount(15);
  for(const panel of await page.locator('.cut').all())await expect(panel).toBeVisible();
  await expect(page.getByRole('link',{name:'View Raan'})).toHaveAttribute('href','/#p-leg');
  await context.close();
});

test('a failed guide request keeps the link and leaves no empty gap',async({page})=>{
  await page.route('**/cuts/',route=>route.abort());
  await page.goto('/');
  await page.locator('#atlas').scrollIntoViewIfNeeded();
  await expect.poll(()=>page.locator('#atlas').evaluate(e=>e.getBoundingClientRect().height)).toBeLessThan(400);
  await expect(page.getByRole('link',{name:'See all cuts on one page'})).toBeVisible();
});
