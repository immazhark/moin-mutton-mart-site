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

test('privacy and not-found pages use the storefront colours and type',async({page})=>{
  const look=()=>page.evaluate(()=>{const css=(s:string)=>getComputedStyle(document.querySelector(s)!);return [css('h1').fontFamily.split(',')[0],css('h1').color,css('html').backgroundColor,css('.site-header').backgroundColor];});
  for(const path of ['/privacy/','/404.html']){
    await page.goto(path);
    expect(await look(),path).toEqual(['Fraunces','rgb(26, 20, 19)','rgb(248, 245, 239)','rgb(23, 22, 20)']);
  }
});

test('the arrow after a cut name never stands alone on a line',async({page})=>{
  for(const width of [320,360,390,430]){
    await page.setViewportSize({width,height:844});
    await page.goto('/');
    await page.evaluate(()=>document.fonts.ready);
    const alone=await page.locator('.product-heading h3').evaluateAll(names=>names.filter(h=>{const text=document.createRange();text.selectNodeContents(h);return h.getBoundingClientRect().height-text.getBoundingClientRect().height>12;}).map(h=>h.textContent));
    expect(alone,String(width)).toEqual([]);
  }
});
