import {test,expect,type Page} from '@playwright/test';

async function open(page:Page,width:number,height=900){
  await page.setViewportSize({width,height});
  await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
  await page.evaluate(()=>document.fonts.ready);
}

test('desktop navigation is sticky, active and hover underlines do not use a pill',async({page})=>{
  await open(page,1920,1080);
  const header=page.locator('.site-header'),home=page.locator('.site-nav a').first(),cuts=page.locator('.site-nav a').nth(1);
  const look=(el:typeof home)=>el.evaluate(e=>({bg:getComputedStyle(e).backgroundColor,underline:getComputedStyle(e,'::after').transform,height:getComputedStyle(e,'::after').height,weight:getComputedStyle(e).fontWeight}));
  const initial=await look(home);
  expect(initial.bg).toBe('rgba(0, 0, 0, 0)');expect(initial.height).toBe('3px');expect(initial.weight).toBe('500');
  expect(initial.underline).not.toBe((await look(cuts)).underline);
  await cuts.hover();
  await expect.poll(async()=>(await look(cuts)).underline).toBe(initial.underline);
  expect((await look(cuts)).bg).toBe(initial.bg);
  await page.locator('#visit-title').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await expect.poll(()=>header.evaluate(el=>Math.round(el.getBoundingClientRect().top))).toBe(0);
});

test('desktop Basket retains its shape and size on hover',async({page})=>{
  await open(page,1920,1080);
  await page.locator('#cut-group-0').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  const basket=page.locator('.app-dock button');
  await expect(basket).toBeVisible();
  const metrics=()=>basket.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {radius:s.borderRadius,w:r.width,h:r.height};});
  const before=await metrics();
  await basket.hover();
  expect(await metrics()).toEqual(before);
  await basket.focus();
  expect(await metrics()).toEqual(before);
});

for(const width of [320,390,1440])test('FAQ chevrons share one end column and external links have no decorative trailing mark at '+width,async({page})=>{
  await open(page,width);
  const rows=await page.locator('.order-guide summary').evaluateAll(els=>els.map(e=>{
    const r=e.getBoundingClientRect(),p=getComputedStyle(e,'::after');
    return {right:r.right,iconWidth:p.width,flex:p.flexShrink,justify:getComputedStyle(e).justifyContent,question:e.querySelector('span')?.textContent};
  }));
  expect(rows.length).toBeGreaterThan(3);
  for(const row of rows){expect(row.right).toBeCloseTo(rows[0].right,0);expect(row.iconWidth).toBe('20px');expect(row.flex).toBe('0');expect(row.justify).toBe('space-between');expect(row.question).toBeTruthy();}
  const links=page.locator(':is(.visit-band,.site-footer) a[target=_blank]');
  expect(await links.count()).toBeGreaterThan(4);
  for(const link of await links.all()){
    expect(await link.evaluate(e=>getComputedStyle(e,'::after').content)).toMatch(/^(none|normal)$/);
    await expect(link).toHaveAccessibleName(/opens in a new tab/);
    await expect(link).toHaveAttribute('rel',/noopener/);
  }
});
