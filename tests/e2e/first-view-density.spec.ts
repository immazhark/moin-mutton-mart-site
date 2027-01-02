import {test,expect} from '@playwright/test';

test('the first complete cut and its truthful rate remain above the fixed dock on a standard phone',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const first=page.locator('.product-card[data-product="mutton-bone"]');
  const add=first.getByRole('button',{name:'Add Mutton with bone',exact:true});
  await expect(add).toBeEnabled();
  await expect(first.locator('[data-role="rate"]')).toHaveText('Ask for today’s rate');
  await expect(page.locator('.shop-promises')).toContainText('Free home delivery');
  await expect.poll(()=>page.evaluate(()=>{
    const card=document.querySelector('.product-card[data-product="mutton-bone"]')!;
    const dock=document.querySelector('.app-bottom')!;
    card.scrollIntoView({block:'center'});
    const rect=card.getBoundingClientRect(),bar=dock.getBoundingClientRect();
    return rect.bottom<=bar.top-4&&rect.top>=0;
  }),{message:'Entire first cut should fit above the dock without scrolling'}).toBe(true);
  const bounds=await add.boundingBox();
  expect(bounds!.height).toBeGreaterThanOrEqual(44);
  expect(bounds!.width).toBeGreaterThanOrEqual(44);
  await add.click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog',{name:'Your request'})).toBeVisible();
});


test('the first cut is fully discoverable above the dock at a narrow 320px viewport',async({page})=>{
  await page.setViewportSize({width:320,height:844});
  await page.goto('/');
  const first=page.locator('.product-card[data-product="mutton-bone"]');
  const add=first.getByRole('button',{name:'Add Mutton with bone',exact:true});
  await expect(add).toBeEnabled();
  await expect(first.locator('[data-role="rate"]')).toHaveText('Ask for today’s rate');
  await expect(page.locator('.shop-promises')).toContainText('Free home delivery');
  await expect.poll(()=>page.evaluate(()=>{
    const card=document.querySelector('.product-card[data-product="mutton-bone"]')!;
    const dock=document.querySelector('.app-bottom')!;
    card.scrollIntoView({block:'center'});
    const rect=card.getBoundingClientRect(),bar=dock.getBoundingClientRect();
    return rect.bottom<=bar.top-4&&rect.top>=0;
  }),{message:'A narrow phone should show the complete first cut without the fixed dock obscuring it'}).toBe(true);
  const bounds=await add.boundingBox();
  expect(bounds!.height).toBeGreaterThanOrEqual(44);
  expect(bounds!.width).toBeGreaterThanOrEqual(44);
  await add.click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog',{name:'Your request'})).toBeVisible();
});


test('wide counter keeps the full first merchandise row and primary action clear of the dock',async({page})=>{
  await page.setViewportSize({width:1280,height:844});
  await page.goto('/');
  const cards=page.locator('.counter-group[data-group="Mutton"] .product-card');
  await expect(cards).toHaveCount(8);
  await expect(cards.first().getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
  await expect.poll(()=>page.evaluate(()=>{
    document.querySelector('.counter-group[data-group="Mutton"] .product-card')!.scrollIntoView({block:'center'});
    const dock=document.querySelector('.app-bottom')!;
    const bottom=dock.getClientRects().length?dock.getBoundingClientRect().top:innerHeight;
    const top=document.querySelector('.site-header')!.getBoundingClientRect().bottom;
    const cards=[...document.querySelectorAll('.counter-group[data-group="Mutton"] .product-card')].slice(0,3);
    return cards.every(card=>{
      const bounds=card.getBoundingClientRect();
      const name=card.querySelector('.product-heading')!.getBoundingClientRect();
      const action=card.querySelector('.add')!.getBoundingClientRect();
      const rate=card.querySelector('.rate')!.getBoundingClientRect();
      return bounds.top>=top&&bounds.bottom<=bottom-4&&name.bottom<=action.top&&rate.bottom<=action.top&&action.width>=44&&action.height>=44;
    });
  }),{message:'Wide merchandise names/rates and Add actions must fit and not overlap the dock'}).toBe(true);
  await cards.first().getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog',{name:'Your request'})).toBeVisible();
});

test('the first cut clears the dock at 360px and footer links meet the 44px target',async({page})=>{
  await page.setViewportSize({width:360,height:844});
  await page.goto('/');
  const add=page.locator('.product-card[data-product="mutton-bone"]').getByRole('button',{name:'Add Mutton with bone',exact:true});
  await expect(add).toBeEnabled();
  await expect.poll(()=>page.evaluate(()=>{
    const el=document.querySelector('.product-card[data-product="mutton-bone"]')!;el.scrollIntoView({block:'center'});
    const card=el.getBoundingClientRect();
    const bar=document.querySelector('.app-bottom')!.getBoundingClientRect();
    const head=document.querySelector('.hero-title')!.getBoundingClientRect();
    return card.top<0?-9999:Math.round(bar.top-4-card.bottom)+' headlineH='+Math.round(head.height)+' cardBottom='+Math.round(card.bottom)+' dockTop='+Math.round(bar.top);
  }),{message:'A 360px phone should show the whole first cut above the dock (value is spare px, then measurements)'}).toMatch(/^\d/);
  for(const link of await page.locator('.site-footer a').all()){
    const box=await link.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
});

test('a first-row Add stays reachable above the dock on a very short laptop window',async({page})=>{
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/');
  const add=page.locator('.counter-group[data-group="Mutton"] .product-card').first().getByRole('button',{name:'Add Mutton with bone',exact:true});
  await expect(add).toBeEnabled();
  await add.focus();
  await expect.poll(()=>add.evaluate(el=>{
    const dock=document.querySelector('.app-bottom')!;
    const bottom=dock.getClientRects().length?dock.getBoundingClientRect().top:innerHeight;
    const top=document.querySelector('.site-header')!.getBoundingClientRect().bottom;
    const box=el.getBoundingClientRect();
    return box.top>=top&&box.bottom<=bottom&&el.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2));
  })).toBe(true);
});

test('the free delivery claim always shows its approximate distance limit',async({page})=>{
  await page.goto('/');
  const promise=page.locator('.delivery-promise');
  for(const width of [320,360,390,430,768,899,900,1280]){
    await page.setViewportSize({width,height:844});
    await expect(promise.getByText('within approx. 4–5 km.'),`limit visible at ${width}px`).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    // Longer guidance needs the wide layout; the delivery FAQ states it on phones.
    await expect(promise.getByText('Ask about Rapido.',{exact:false}).last()).toBeVisible({visible:width>=900});
  }
});
