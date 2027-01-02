import {test,expect,type Page} from '@playwright/test';
import {dishCuts,dishes,regions} from '../../src/data/cuts';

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

test('the cut shown first is also the selected one, and is not announced',async({page})=>{
  await open(page,1280);
  await expect(title(page)).toHaveText('Hind leg Raan');
  await expect(page.locator('#atlas button[aria-pressed=true]')).toHaveText(['6 Hind leg']);
  await expect(page.locator('#atlas .sr-only[role=status]')).toHaveText('');
  // A preview does not move the selection, and leaving the drawing returns to it.
  await page.locator('.zone[data-cut=ribs]').hover();
  await expect(title(page)).toHaveText('Rack and ribs Chanp');
  await expect(page.locator('#atlas button[aria-pressed=true]')).toHaveText(['6 Hind leg']);
  await page.locator('#atlas-title').hover();
  await expect(title(page)).toHaveText('Hind leg Raan');
});

for(const width of [390,1348])test(`closing the details returns to the guide at ${width}px`,async({page})=>{
  await open(page,width);
  await cut(page,/Shoulder/).click();
  const view=page.getByRole('link',{name:'View Dasti'}),details=page.getByRole('dialog',{name:'Mutton shoulder'});
  const back=async()=>{
    await expect(details).toBeHidden();
    await expect(view).toBeFocused();
    await expect(view).toBeInViewport();
    await expect(title(page)).toHaveText('Shoulder Dasti');
  };
  await view.click();
  await details.getByRole('button',{name:'Close cut details'}).click();
  await back();
  await page.keyboard.press('Enter');
  await expect(details).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await back();
  // The card in the catalogue may be filtered out; the guide link is still the opener.
  await page.getByRole('searchbox',{name:'Search the range'}).fill('kidney');
  await expect(page.locator('#p-shoulder')).toBeHidden();
  await view.click();
  await expect(details.getByText('Representative image.')).toBeVisible();
  await page.keyboard.press('Escape');
  await back();
});

for(const [width,height,touch] of [[320,568,true],[360,740,true],[390,844,true],[1363,768,false],[1920,1080,false]] as const)test(`choosing a cut brings its details into view at ${width}x${height}`,async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,hasTouch:touch,viewport:{width,height}}),page=await context.newPage();
  await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
  await page.locator('#atlas').scrollIntoViewIfNeeded();
  await expect(page.locator('.guide.live')).toBeVisible();
  // Speciality cuts sit below the details; on a phone the drawing sits above them.
  for(const [control,name,at] of [['.special [data-cut=kidney]','Kidney Gurda',.12],['.special [data-cut=brain]','Brain Bheja',.45],['.special [data-cut=boti-set]','Boti set',.71],['.sheep .zone[data-cut=shoulder]','Shoulder Dasti',.6]] as const){
    const target=page.locator('#atlas '+control);
    await target.evaluate((el,at)=>{const r=el.getBoundingClientRect();scrollBy({top:r.top+r.height/2-innerHeight*at,behavior:'instant'});},at);
    const box=(await target.boundingBox())!,x=box.x+box.width/2,y=box.y+box.height/2;
    if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
    await expect(title(page)).toHaveText(name);
    await expect(title(page)).toBeInViewport({ratio:1});
    // The page may have moved under a resting pointer, or under the tapped point: that, or a small tremor, is not a new choice.
    await page.waitForTimeout(250);if(!touch)await page.mouse.move(x+1,y);
    await expect(title(page)).toHaveText(name);
    // Nothing fixed to the screen covers the name.
    expect(await title(page).evaluate(h=>{const r=h.getBoundingClientRect();return h.closest('.cut')!.contains(document.elementFromPoint(r.left+8,r.top+r.height/2));})).toBe(true);
  }
  await context.close();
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

test('choosing a dish marks the suggested cuts',async({page})=>{
  await open(page,390);
  await page.getByLabel('Cooking a dish?').selectOption('Nihari');
  await expect(page.locator('#atlas [role=status]')).toHaveText('Suggested: Shanks, Trotters, Neck (Gardan), Head (Siri).');
  await expect(page.locator('#atlas .cut-list button.rec')).toHaveText([/Head/,/Neck/,/Shanks/,/Trotters/]);
  await expect(page.locator('.zone.rec')).toHaveCount(4);
  await page.getByLabel('Cooking a dish?').selectOption('');
  await expect(page.locator('#atlas .rec')).toHaveCount(0);
});

test('every dish offers exactly its mapped cuts and products, and says them once',async({page})=>{
  await open(page,1280);
  const select=page.getByLabel('Cooking a dish?'),picks=page.locator('#atlas .picks');
  await expect(select.locator('option')).toHaveText(['Choose a dish',...dishes.map(d=>d.name)]);
  for(const dish of dishes){
    await select.selectOption(dish.name);
    await expect(select).toHaveValue(dish.name);
    expect(await picks.locator('button').evaluateAll(all=>all.map(e=>(e as HTMLElement).dataset.cut))).toEqual(dish.cuts);
    expect(await picks.locator('a').evaluateAll(all=>all.map(e=>(e as HTMLElement).dataset.view))).toEqual(dish.counter??[]);
    await expect(page.locator('#atlas [role=status]')).toHaveText('Suggested: '+dishCuts(dish).map(c=>c.name).join(', ')+'.');
    expect(await page.locator('.zone.rec').evaluateAll(all=>all.map(e=>(e as SVGElement).dataset.cut).sort())).toEqual([...dish.cuts].sort());
  }
  // One live region, so a suggestion is announced once.
  await expect(page.locator('#atlas :is([role=status],[aria-live])')).toHaveCount(1);
  await select.selectOption('');
  await expect(picks.locator('*')).toHaveCount(0);
  await expect(page.locator('#atlas [role=status]')).toHaveText('');
});

for(const width of [390,1280])test(`a suggestion selects its cut or opens its product at ${width}px`,async({page})=>{
  await open(page,width);
  const select=page.getByLabel('Cooking a dish?'),picks=page.locator('#atlas .picks');
  for(const dish of dishes){
    await select.selectOption(dish.name);
    for(const id of dish.cuts){
      await picks.locator(`[data-cut=${id}]`).click();
      await expect(page.locator('.cut.on')).toHaveId('cut-'+id);
      await expect(title(page)).toBeInViewport({ratio:1});
      await expect(page.locator(`.cut-list [data-cut=${id}]`)).toHaveAttribute('aria-pressed','true');
      // A cut without a product stays selectable and says so.
      if(!regions.find(r=>r.id===id)!.productId)await expect(page.locator('.cut.on')).toContainText('It is not on our list');
    }
    for(const id of dish.counter??[]){
      const view=picks.locator(`[data-view=${id}]`),name=await page.locator(`#p-${id} h3`).innerText();
      await view.focus();await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog',{name})).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(view).toBeFocused();
    }
  }
});

for(const [width,size] of [[320,'100%'],[320,'200%'],[390,'100%'],[390,'200%'],[1280,'100%'],[1280,'200%']] as const)test(`the dish list shows its longest choice at ${width}px and ${size} text`,async({page})=>{
  await open(page,width);
  await page.evaluate(size=>document.documentElement.style.setProperty('font-size',size,'important'),size);
  const select=page.getByLabel('Cooking a dish?');
  const longest=dishes.map(d=>d.name).sort((a,b)=>b.length-a.length)[0];
  for(const value of ['',longest]){
    await select.selectOption(value);
    const fit=await select.evaluate((el:HTMLSelectElement)=>{
      const style=getComputedStyle(el),context=document.createElement('canvas').getContext('2d')!;context.font=style.font;
      return {text:context.measureText(el.selectedOptions[0].text).width,room:el.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)};
    });
    expect(fit.room).toBeGreaterThanOrEqual(fit.text);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('the dish list keeps its border, text and an arrow in forced colours',async({page})=>{
  await page.emulateMedia({forcedColors:'active'});
  await open(page,390);
  const look=await page.getByLabel('Cooking a dish?').evaluate(el=>{const s=getComputedStyle(el);return {arrow:s.appearance,image:s.backgroundImage,border:s.borderTopWidth,same:s.color===s.backgroundColor};});
  expect(look).toEqual({arrow:'auto',image:'none',border:'1px',same:false});
});

test('suggested, selected and previewed cuts differ by more than colour',async({page})=>{
  await open(page,1280);
  await page.getByLabel('Cooking a dish?').selectOption('Nihari');
  await cut(page,/Neck/).click();
  const mark=(id:string)=>page.locator(`.cut-list [data-cut=${id}]`).evaluate(el=>({
    star:getComputedStyle(el,'::after').content.includes('★'),tick:getComputedStyle(el,'::before').backgroundImage.includes('.svg'),ring:getComputedStyle(el).outlineStyle==='solid'}));
  expect(await mark('head')).toEqual({star:true,tick:false,ring:false});
  expect(await mark('neck')).toEqual({star:true,tick:true,ring:true});
  expect(await mark('loin')).toEqual({star:false,tick:false,ring:false});
  const star=page.locator('.marks text'),tick=page.locator('.marks image');
  expect(await star.evaluateAll(all=>all.filter(e=>getComputedStyle(e).display!=='none').map(e=>(e as SVGElement).dataset.cut).sort())).toEqual(['head','neck','shanks','trotters']);
  expect(await tick.evaluateAll(all=>all.filter(e=>getComputedStyle(e).display!=='none').map(e=>(e as SVGElement).dataset.cut))).toEqual(['neck']);
  await page.locator('.zone[data-cut=ribs]').hover();
  await expect(page.locator('.names [data-cut=ribs]')).toHaveCSS('text-decoration-line','underline');
  await expect(page.locator('.names [data-cut=loin]')).toHaveCSS('text-decoration-line','none');
});

for(const [width,height] of [[390,844],[1280,800]] as const)for(const [id,product] of [['kidney','Kidney'],['boti-set','Boti set']] as const)test(`${id} shows its panel and returns to the same place at ${width}px`,async({page})=>{
  await open(page,width);await page.setViewportSize({width,height});
  await page.locator(`.special [data-cut=${id}]`).click();
  await expect(page.locator('.cut.on')).toHaveId('cut-'+id);
  await expect(title(page)).toBeInViewport({ratio:1});
  const view=page.locator('.cut.on .cut-action');
  await expect(view).toBeInViewport({ratio:1});
  // At the very bottom of the screen the returning focus would scroll the page.
  await view.evaluate(el=>scrollBy({top:el.getBoundingClientRect().bottom-innerHeight+70,behavior:'instant'}));
  const top=()=>view.evaluate(el=>Math.round(el.getBoundingClientRect().top)),before=await top();
  await view.evaluate((el:HTMLElement)=>el.click());
  await expect(page.getByRole('dialog',{name:product})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(view).toBeFocused();
  await expect.poll(top).toBe(before);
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
  const sheep=(await page.getByRole('img',{name:/^Side view of a sheep/}).boundingBox())!;
  expect(sheep.width/sheep.height).toBeCloseTo(546/486,1);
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

test('a tap pins a cut from the drawing and from the list',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,hasTouch:true});
  const page=await context.newPage();
  await open(page,390);
  await page.locator('.zone[data-cut=shoulder]').tap();
  await expect(title(page)).toHaveText('Shoulder Dasti');
  await expect(cut(page,/Shoulder/)).toHaveAttribute('aria-pressed','true');
  await cut(page,/Trotters/).tap();
  await expect(title(page)).toHaveText('Trotters');
  await expect(cut(page,/Shoulder/)).toHaveAttribute('aria-pressed','false');
  await context.close();
});

test('the full cut page fits every width and matches the home guide',async({page})=>{
  await open(page,1280);
  const text=()=>page.locator('.cut').evaluateAll(cuts=>cuts.map(c=>c.id+c.textContent!.replace(/\s+/g,' ').trim()));
  const home=await text();
  const products=await page.locator('.product-card').evaluateAll(cards=>cards.map(c=>'/#'+c.id));
  await page.goto('/cuts/');
  expect(await text()).toEqual(home);
  // Every action opens a product that exists; the page states no price, stock or offer of its own.
  for(const href of await page.locator('.cut-action').evaluateAll(links=>links.map(a=>a.getAttribute('href')!)))expect(products).toContain(href);
  expect(await page.locator('main').innerText()).not.toMatch(/₹|\brs\b|per kg|in stock|sold out/i);
  expect(await page.locator('script[type="application/ld+json"]').count()).toBe(0);
  expect(await page.content()).not.toMatch(/goat|lamb/i);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',/^Mutton cuts explained: where each cut is on the sheep/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,nofollow');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',/\/cuts\/$/);
  for(const width of [320,390,768,1024,1440,1920]){
    await page.setViewportSize({width,height:844});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    for(const link of await page.locator('.cut-list a,.cut-action,.atlas-link').all())expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.locator('.cut-action[data-view=leg]').click();
  await expect(page.locator('#p-leg')).toBeInViewport();
});
