import {test,expect} from '@playwright/test';
// E13: structured data must describe only what a visitor can see on the page.
test('JSON-LD phone and address match visible page content',async({page})=>{
  await page.goto('/');
  const graph:Record<string,any>[]=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent()??'')['@graph'];
  const store=graph.find(n=>n['@type']==='Store')!;
  // The visit section is content-visibility:auto, so its text exists for visitors only once scrolled near.
  await page.locator('.visit-address').scrollIntoViewIfNeeded();
  const text=()=>page.locator('body').innerText().then(t=>t.replace(/\s+/g,' '));
  await expect.poll(async()=>(await text()).includes(store.address.postalCode)).toBe(true);
  const body=await text();
  const digits=(s:string)=>s.replace(/\D/g,'');
  const tels=await page.locator('a[href^="tel:"]').evaluateAll(a=>a.map(x=>x.getAttribute('href')!));
  for(const tel of store.telephone)expect(tels.map(digits)).toContain(digits(tel));
  await expect(page.locator('a[href="https://g.page/r/CWqhACwWfIT_ECE/review"]')).toBeVisible();
  expect(body).toContain('Cash and UPI accepted.');
  expect(body).toContain('Mallepally');
  expect(body).toContain(store.address.postalCode);
  expect(graph.some(n=>n['@type']==='FAQPage')).toBe(false); // add a visible-text check here if FAQ markup is ever added
});
