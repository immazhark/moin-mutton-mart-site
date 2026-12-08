import {test,expect} from '@playwright/test';
// E11: the served manifest has a stable identity and every icon loads at its declared size.
test('served manifest is installable: identity, scope, icons and late link',async({page,request})=>{
  await page.goto('/');
  await expect.poll(()=>page.locator('link[rel="manifest"]').getAttribute('href')).toBe('/manifest.webmanifest');
  const res=await request.get('/manifest.webmanifest');
  expect(res.status()).toBe(200);
  const m=await res.json();
  expect(m).toMatchObject({id:'/',start_url:'/',scope:'/',display:'standalone'});
  expect(m.icons.some((i:{purpose?:string})=>i.purpose==='maskable')).toBe(true);
  for(const icon of m.icons as {src:string;sizes:string;type:string}[]){
    const r=await request.get(icon.src);
    expect(r.status(),icon.src).toBe(200);
    expect(r.headers()['content-type']).toContain(icon.type);
    const b=await r.body();
    const [w,h]=icon.sizes.split('x').map(Number);
    expect([b.readUInt32BE(16),b.readUInt32BE(20)],icon.src).toEqual([w,h]);
  }
  const touch=await request.get(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href') as string);
  const t=await touch.body();
  expect([t.readUInt32BE(16),t.readUInt32BE(20)]).toEqual([180,180]);
});
