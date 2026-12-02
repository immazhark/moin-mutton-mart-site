import {test,expect} from '@playwright/test';

test('the first complete cut and its truthful rate remain above the fixed dock on a standard phone',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const first=page.locator('.product-card[data-product="mutton-bone"]');
  const add=first.getByRole('button',{name:'Add Mutton with bone',exact:true});
  await expect(add).toBeEnabled();
  await expect(first.locator('[data-role="rate"]')).toHaveText('Ask for today’s rate');
  await expect(page.locator('.shop-promises')).toContainText('Free home delivery');
  await expect(page.locator('.market-hero-photo figcaption')).toHaveText('Cooking inspiration');
  await expect.poll(()=>page.evaluate(()=>{
    const card=document.querySelector('.product-card[data-product="mutton-bone"]')!;
    const dock=document.querySelector('.app-bottom')!;
    const rect=card.getBoundingClientRect(),bar=dock.getBoundingClientRect();
    return scrollY===0&&rect.bottom<=bar.top-4&&rect.top>=0;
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
  await expect(page.locator('.market-hero-photo figcaption')).toHaveText('Cooking inspiration');
  await expect.poll(()=>page.evaluate(()=>{
    const card=document.querySelector('.product-card[data-product="mutton-bone"]')!;
    const dock=document.querySelector('.app-bottom')!;
    const rect=card.getBoundingClientRect(),bar=dock.getBoundingClientRect();
    return scrollY===0&&rect.bottom<=bar.top-4&&rect.top>=0;
  }),{message:'A narrow phone should show the complete first cut without the fixed dock obscuring it'}).toBe(true);
  const bounds=await add.boundingBox();
  expect(bounds!.height).toBeGreaterThanOrEqual(44);
  expect(bounds!.width).toBeGreaterThanOrEqual(44);
  await add.click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog',{name:'Your request'})).toBeVisible();
});
