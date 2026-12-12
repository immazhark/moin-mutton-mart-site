import {test,expect} from '@playwright/test';

const visible=(page:import('@playwright/test').Page)=>page.locator('.app-bottom').evaluate(el=>getComputedStyle(el).visibility==='visible');

for(const [width,height] of [[1440,900],[1024,768]]){
  test(`desktop tray stays hidden over the hero, then appears below it at ${width}x${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.goto('/');
    await expect(page.locator('.catalogue')).toHaveAttribute('data-mounted','true');
    expect(await visible(page)).toBe(false);
    await expect(page.locator('.app-bottom a[data-dock=quick]')).toBeHidden();
    await page.locator('#cut-range').scrollIntoViewIfNeeded();
    await page.evaluate(()=>window.scrollTo(0,document.querySelector('.market-hero')!.getBoundingClientRect().bottom+scrollY+40));
    await expect.poll(()=>visible(page)).toBe(true);
    await page.evaluate(()=>window.scrollTo(0,0));
    await expect.poll(()=>visible(page)).toBe(false);
  });
}

test('phone dock is never hidden by the hero rule',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.locator('.catalogue')).toHaveAttribute('data-mounted','true');
  expect(await visible(page)).toBe(true);
});

test('a saved basket keeps the review bar reachable over the hero on desktop',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await page.evaluate(()=>localStorage.setItem('moin-request-v2',JSON.stringify({version:2,startedAt:Date.now(),items:[{productId:'mutton-bone',quantity:500}]})));
  await page.reload();
  await expect(page.getByRole('button',{name:'Review request'})).toBeVisible();
});
