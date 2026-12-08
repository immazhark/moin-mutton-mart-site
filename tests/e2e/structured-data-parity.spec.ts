import {test,expect} from '@playwright/test';
// E13: structured data must describe only what a visitor can see on the page.
test('JSON-LD phone and address match visible page content',async({page})=>{
  await page.goto('/');
  const graph:Record<string,any>[]=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent()??'')['@graph'];
  const store=graph.find(n=>n['@type']==='Store')!;
  const body=(await page.locator('body').innerText()).replace(/\s+/g,' ');
  const digits=(s:string)=>s.replace(/\D/g,'');
  const tels=await page.locator('a[href^="tel:"]').evaluateAll(a=>a.map(x=>x.getAttribute('href')!));
  expect(tels.map(digits)).toContain(digits(store.telephone));
  expect(body).toContain('Mallepally');
  expect(body).toContain(store.address.postalCode);
  expect(graph.some(n=>n['@type']==='FAQPage')).toBe(false); // add a visible-text check here if FAQ markup is ever added
});
