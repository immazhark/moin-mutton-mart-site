import {test,expect} from '@playwright/test';
import {measureCounter} from '../support/payload';
test('cold public preview meets static payload budget without loading owner SDK',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByText('Live rates unavailable · ask the shop')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await measureCounter(page);
});

// Each route loads its own styles, not the entire merchandise and checkout cascade.
test('utility and owner routes omit storefront CSS and keep local external styles',async({page})=>{
  for(const [path,budget] of [['/privacy/',12000],['/404.html',12000],['/admin/',30000]] as const){
    await page.goto(path);
    const links=await page.locator('link[rel="stylesheet"]').evaluateAll(nodes=>nodes.map(n=>(n as HTMLLinkElement).href));
    expect(links.length,path).toBeGreaterThan(0);
    let bytes=0;
    for(const href of new Set(links)){
      expect(new URL(href).origin).toBe(new URL(page.url()).origin);
      const response=await page.request.get(href);
      expect(response.ok()).toBe(true);
      const body=await response.body();bytes+=body.byteLength;
      expect(body.toString(),path).not.toMatch(/\\.product-card\\b|\\.market-hero\\b|\\.basket-bar\\b/);
    }
    expect(bytes,path).toBeLessThanOrEqual(budget);
    console.log('ROUTE_CSS '+JSON.stringify({path,bytes,stylesheets:links.length}));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
});
