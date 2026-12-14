import {test,expect} from '@playwright/test';

test('cut atlas selects a zone by pointer and keyboard and adds the matching cut',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const add=page.getByRole('button',{name:'Add Mutton neck',exact:true});
  await expect(add).toBeEnabled();
  await page.locator('#atlas').evaluate(el=>el.parentElement!.scrollIntoView());
  const neck=page.getByRole('button',{name:'Gardan, the neck'});
  await expect(neck).toBeVisible();
  await neck.focus();
  await page.keyboard.press('Enter');
  await expect(neck).toHaveAttribute('aria-pressed','true');
  const pick=page.locator('[data-role=atlas-pick]');
  await expect(pick).toBeVisible();
  await expect(pick.locator('[data-role=pick-name]')).toHaveText('Mutton neck');
  await pick.getByRole('button',{name:/Add/}).click();
  await expect(page.locator('.product-card[data-product=neck] .stepper, .product-card[data-product=neck] [data-action=decrease]').first()).toBeVisible();
  await page.locator('#z-paya path').first().click();
  await expect(neck).toHaveAttribute('aria-pressed','false');
  await expect(pick.locator('[data-role=pick-name]')).toContainText('Paya');
});

// The catalogue section starts in the first view, so the atlas observer fires at once. Its fetch
// then raced the hero and fonts and could add ~75 ms to the simulated mobile LCP.
test('cut atlas fetches its SVG only after the page load event',async({page})=>{
  await page.setViewportSize({width:412,height:823});
  await page.goto('/');
  await expect(page.locator('#atlas')).toBeVisible();
  const t=await page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const svg=performance.getEntriesByType('resource').find(e=>e.name.endsWith('/art/atlas.svg'));
    return {load:nav.loadEventStart,svg:svg?.startTime??-1};
  });
  expect(t.svg).toBeGreaterThanOrEqual(t.load);
});
