import {test,expect} from '@playwright/test';

const key='moin-request-v2';

test('resuming after missed storage deletion clears the active basket and notes',async({page})=>{
  await page.goto('/');
  const card=page.locator('[data-product="mutton-bone"]');
  await card.getByRole('button',{name:/^Add /}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await page.getByText('Add a note (optional)',{exact:true}).click();
  await page.getByRole('textbox',{name:'Order note'}).fill('Temporary preparation note');
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).not.toBeNull();
  // A same-document deletion intentionally produces no storage event. This
  // simulates returning to a cached page that missed another tab's deletion.
  await page.evaluate(k=>{
    localStorage.removeItem(k);
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
  },key);
  await expect(page.getByText('Nothing selected yet.')).toBeVisible();
  await expect(page.locator('[data-role="order-note"]')).toHaveValue('');
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
});

test('resuming preserves a memory-only basket when saving is unavailable',async({page})=>{
  await page.addInitScript(k=>{
    const save=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(name===k)throw new DOMException('Storage unavailable','QuotaExceededError');
      return save.call(this,name,value);
    };
  },key);
  await page.goto('/');
  const card=page.locator('[data-product="mutton-bone"]');
  await card.getByRole('button',{name:/^Add /}).click();
  await expect(page.getByRole('button',{name:'Review request'})).toBeVisible();
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await expect(page.getByRole('button',{name:'Review request'})).toBeVisible();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.locator('[data-role="lines"] h3')).toHaveCount(1);
});
