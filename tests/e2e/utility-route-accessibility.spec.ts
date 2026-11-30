import {test,expect} from '@playwright/test';

test('not-found recovery offers a first-tab skip link and accessible main target',async({page})=>{
  await page.goto('/404.html');
  await page.keyboard.press('Tab');
  const skip=page.getByRole('link',{name:'Skip to page content'});
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByRole('heading',{level:1})).toHaveText('This page is not on the counter');
  await expect(page.getByRole('link',{name:'Back to the counter'})).toHaveAttribute('href','/');
});

for(const path of ['/404.html','/admin/']){
  test(path+' has a descriptive private-page document head',async({page})=>{
    await page.goto(path);
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    const description=await page.locator('meta[name="description"]').getAttribute('content');
    expect(description?.trim().length??0).toBeGreaterThan(25);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,nofollow');
    expect(await page.evaluate(()=>document.compatMode)).toBe('CSS1Compat');
  });
}
