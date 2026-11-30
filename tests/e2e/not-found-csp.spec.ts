import {test,expect} from '@playwright/test';

for(const [path,code] of [['/404.html',200],['/missing-security-probe',404]] as const){
  test(path+' preserves recovery and prevents script execution',async({page})=>{
    const response=await page.goto(path);
    expect(response?.status()).toBe(code);
    const policy=page.locator('meta[http-equiv="Content-Security-Policy"]');
    await expect(policy).toHaveAttribute('content',/script-src 'none'/);
    await expect(page.getByRole('heading',{level:1})).toHaveText('This page is not on the counter');
    await expect(page.getByRole('link',{name:'Back to the counter'})).toHaveAttribute('href','/');
    await expect(page.locator('.brand img')).toBeVisible();
    await expect.poll(()=>page.locator('.brand img').evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
    await page.evaluate(()=>{
      document.addEventListener('securitypolicyviolation',e=>{
        if(e.disposition==='enforce'&&e.effectiveDirective.startsWith('script-src'))document.documentElement.dataset.qaBlocked='yes';
      });
      const script=document.createElement('script');
      script.textContent="document.documentElement.dataset.qaRan='yes'";
      document.head.append(script);
    });
    await expect(page.locator('html')).toHaveAttribute('data-qa-blocked','yes');
    await expect(page.locator('html')).not.toHaveAttribute('data-qa-ran','yes');
    await page.getByRole('link',{name:'Back to the counter'}).click();
    await expect(page.getByRole('heading',{name:'Choose your cuts'})).toBeVisible();
  });
}
