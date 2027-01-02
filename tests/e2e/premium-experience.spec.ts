import {test,expect,type Page} from '@playwright/test';

// Unified premium experience: request rows, link behaviour, button states, contact and footer.
async function open(page:Page,width:number){
  await page.setViewportSize({width,height:844});
  await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
}

for(const [width,count] of [[320,3],[390,1],[390,7],[768,10],[1280,18]] as const)test(`Remove stays clear of an open note with ${count} cuts at ${width}px`,async({page})=>{
  await open(page,width);
  const adds=page.locator('.product-body .add');
  for(let i=0;i<count;i++)await adds.nth(i).click();
  await page.getByRole('button',{name:/Review request/}).click();
  const lines=page.locator('.line');
  await expect(lines).toHaveCount(count);
  const gaps=await lines.evaluateAll(all=>all.map(line=>{
    line.querySelector('details')!.open=true;
    const box=(s:string)=>line.querySelector(s)!.getBoundingClientRect();
    const remove=box('[data-action=remove]'),input=box('input'),label=box('[data-role=cut-label]'),stepper=box('.stepper'),summary=box('summary');
    return {input:input.top-remove.bottom,label:label.top-remove.bottom,stepper:Math.max(remove.top-stepper.bottom,remove.left-stepper.right),summary:Math.max(remove.left-summary.right,summary.top-remove.bottom),height:remove.height,width:remove.width,below:line.getBoundingClientRect().bottom-input.bottom};
  }));
  for(const gap of gaps){
    expect(gap.input).toBeGreaterThanOrEqual(12);
    expect(gap.label).toBeGreaterThanOrEqual(0);
    expect(gap.stepper).toBeGreaterThanOrEqual(0);
    expect(gap.summary).toBeGreaterThanOrEqual(0);
    expect(gap.below).toBeGreaterThanOrEqual(12);
    expect(Math.min(gap.height,gap.width)).toBeGreaterThanOrEqual(44);
  }
  const dialog=(await page.getByRole('dialog').boundingBox())!;
  if(width>=768){expect(dialog.width).toBeGreaterThanOrEqual(600);expect(dialog.width).toBeLessThanOrEqual(680);}
  // Focus runs quantity, Remove, then the note.
  await lines.first().locator('[data-action=increase]').focus();
  await page.keyboard.press('Tab');
  await expect(lines.first().locator('[data-action=remove]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(lines.first().locator('summary')).toBeFocused();
});

test('web links open a new tab safely and announce it; other links stay native',async({page})=>{
  for(const path of ['/','/cuts/']){
    await page.goto(path);
    const links=await page.locator('a[href]').evaluateAll(all=>all.map(a=>({href:a.getAttribute('href')!,target:a.getAttribute('target'),rel:a.getAttribute('rel')})));
    expect(links.some(l=>/^https?:/.test(l.href))).toBe(true);
    for(const link of links){
      if(/\.webp$/.test(link.href))continue; // full-size photos open beside the page on purpose
      if(/^https?:/.test(link.href))expect(link).toMatchObject({target:'_blank',rel:'noopener noreferrer'});
      else expect(link.target,link.href).toBeNull();
    }
  }
  await page.goto('/');
  const footer=page.locator('.site-footer');
  await expect(footer.getByRole('link',{name:'Instagram (opens in a new tab)'})).toBeVisible();
  await expect(page.locator('.visit-band').getByRole('link',{name:/Google profile/})).toHaveAttribute('href','https://g.page/r/CWqhACwWfIT_ECE');
});

test('a contact link leaves the page and its basket in place',async({page,context})=>{
  await context.route(/^https:\/\/(?!127\.0\.0\.1)/,route=>route.fulfill({body:'stub'}));
  await open(page,1280);
  await page.locator('[data-product=leg] .add').first().click();
  const popup=context.waitForEvent('page');
  await page.locator('.visit-band').getByRole('link',{name:/Get directions/}).click();
  await popup;
  await expect(page.locator('[data-role=count]')).toHaveText('1 selected cut');
  expect(new URL(page.url()).pathname).toBe('/');
});

test('the retired banner is gone, its neighbours stay, and Google is never contacted',async({page})=>{
  const google:string[]=[];
  page.on('request',r=>{if(/google\.|goo\.gl|g\.page|gstatic/.test(new URL(r.url()).hostname))google.push(r.url());});
  await open(page,390);
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
  await expect(page.getByText('From the counter to your kitchen')).toHaveCount(0);
  await expect(page.locator('.market-banner,img[alt="Illustrative bowl of biryani"]')).toHaveCount(0);
  await expect(page.getByText('Choosing quantities & cuts')).toBeVisible();
  await expect(page.getByText('More cuts to enquire about')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(google).toEqual([]);
});

test('primary and secondary actions answer hover, press and keyboard focus without moving the layout',async({page,isMobile})=>{
  test.skip(isMobile,'Hover styles are for precise pointers.');
  await open(page,1280);
  await page.locator('.visit-band').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  for(const selector of ['.site-header .call','.hero-cta','.visit-message','.visit-actions .btn-secondary']){
    const control=page.locator(selector).first();
    await control.scrollIntoViewIfNeeded();
    await page.mouse.move(0,0);
    const look=()=>control.evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundColor,s.borderColor,s.boxShadow,s.filter].join('|');});
    const size=()=>control.evaluate(e=>[(e as HTMLElement).offsetWidth,(e as HTMLElement).offsetHeight].join());
    const rest=await look(),box=await size();
    await control.hover();
    await expect.poll(look,{message:selector+' hover'}).not.toBe(rest);
    expect(await size()).toBe(box);
    await page.mouse.move(0,0);
    // A key press first makes this a keyboard focus; Safari does not Tab to links by default.
    await page.keyboard.press('Tab');await control.focus();
    await expect(control).toBeFocused();
    expect(await control.evaluate(e=>parseFloat(getComputedStyle(e).outlineWidth))).toBeGreaterThanOrEqual(2);
  }
});

test('footer category links reveal a category that a filter had hidden',async({page})=>{
  await open(page,390);
  await page.locator('[data-category-filter=Mutton]').first().click();
  await expect(page.locator('#cut-group-2')).toBeHidden();
  await page.getByRole('navigation',{name:'Explore the shop'}).getByRole('link',{name:'Chicken'}).click();
  await expect(page.locator('#cut-group-2')).toBeInViewport();
});

for(const width of [320,360,390,430,768,1024,1280,1440,1920])test(`contact and footer fit ${width}px with full-size links`,async({page})=>{
  await open(page,width);
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  for(const link of await page.locator('.visit-band a,.site-footer a').all()){
    const box=(await link.boundingBox())!;
    expect(Math.min(box.width,box.height)).toBeGreaterThanOrEqual(44);
    expect(box.x+box.width).toBeLessThanOrEqual(width);
  }
  for(const icon of await page.locator('.shop-promises .moin-icon').all()){
    const size=(await icon.boundingBox())!.width;
    expect(size).toBeGreaterThanOrEqual(26);expect(size).toBeLessThanOrEqual(40);
  }
  await expect(page.locator('.shop-promises').getByText(/within approx. 4–5 km/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

// Phones and tablets have one basket control, in the bottom bar; desktop has one in the header.
for(const [width,control,label] of [[390,'[data-action=basket-nav]','Basket'],[1280,'[data-header-order]','Your request']] as const)test(`the basket control at ${width}px carries its visible label and live count in the accessible name`,async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/');
  const basket=page.locator(control),step=(id:string)=>page.locator('#p-'+id+' .add');
  await expect(step('leg')).toBeEnabled();
  await expect(page.locator('[data-header-order]')).toBeVisible({visible:width>=1024});
  await expect(basket).toHaveAccessibleName(width>=1024?label:label+', 0 items');
  for(const [id,count] of [['leg','1 item'],['paya','2 items']] as const){
    await step(id).click();
    await expect(basket).toHaveAccessibleName(label+', '+count);
    // The text on screen, in source order, is part of the name (WCAG 2.5.3).
    const badge=basket.locator('[data-role=hdr-count],[data-role=dock-count]');
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText(count[0]);
    const [name,visible]=await basket.evaluate(e=>[e.getAttribute('aria-label')!.replace(',',''),e.textContent!.replace(/\s+/g,' ').trim()]);
    expect(name).toContain(visible);
  }
  await basket.focus();
  await page.keyboard.press('Enter');
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(basket).toBeFocused();
});
