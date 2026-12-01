import {test,expect} from '@playwright/test';

const stylesheet=/\/_astro\/dialogs\.[^/]+\.css$/;
const controller=/\/_astro\/counter\.[^/]+\.js$/;
async function freeze(page:import('@playwright/test').Page){
  const epoch=new Date('2026-01-01T00:00:00Z');
  await page.clock.install({time:epoch});
  await page.clock.pauseAt(new Date(epoch.getTime()+60_000));
}

test('enhancement gives the static hero a rendering opportunity before requesting its graph',async({page})=>{
  await freeze(page);
  const requests:string[]=[];
  page.on('request',request=>{
    const path=new URL(request.url()).pathname;
    if(stylesheet.test(path)||controller.test(path))requests.push(path);
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.market-hero img')).toBeVisible();
  expect(requests).toEqual([]);
  const add=page.getByRole('button',{name:'Add Mutton with bone',exact:true});
  await expect(add).toBeDisabled();
  await page.clock.runFor(200);
  await expect(add).toBeEnabled();
  expect(requests.filter(path=>stylesheet.test(path))).toHaveLength(1);
  expect(requests.filter(path=>controller.test(path))).toHaveLength(1);
  await add.click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog',{name:'Your request'})).toBeVisible();
});

test('a stalled hero cannot hold up the counter beyond the short enhancement deadline',async({page})=>{
  await freeze(page);
  let held=false;
  let release:()=>void=()=>{};
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/art/approved-hero.webp',async route=>{
    held=true;
    await gate;
    await route.continue();
  });
  try{
    await page.goto('/',{waitUntil:'domcontentloaded'});
    await expect.poll(()=>held).toBe(true);
    const add=page.getByRole('button',{name:'Add Mutton with bone',exact:true});
    await expect(add).toBeDisabled();
    await page.clock.runFor(200);
    await expect(add).toBeEnabled();
    await expect(page.getByRole('link',{name:'Call',exact:true})).toBeVisible();
  }finally{
    release();
    await page.waitForLoadState('load');
  }
});
