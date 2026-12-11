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
  await expect(page.getByRole('heading',{name:'Fresh Halal Cuts for Your Kitchen'})).toBeVisible();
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

test('a stalled display font cannot hold up the counter beyond the short enhancement deadline',async({page})=>{
  await freeze(page);
  let held=false;
  let release:()=>void=()=>{};
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/fonts/fraunces.woff2',async route=>{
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

test('frames alone cannot bypass an available but not yet delivered paint signal',async({page})=>{
  await page.addInitScript(()=>{
    // Model a browser with paint-timing support whose first-contentful-paint
    // notification has not arrived. Real frame callbacks still run normally.
    const Native=window.PerformanceObserver;
    window.PerformanceObserver=class extends Native{
      observe(options?:PerformanceObserverInit){
        if(options?.type==='paint'||options?.entryTypes?.includes('paint'))return;
        super.observe(options);
      }
    };
    const entries=performance.getEntriesByName.bind(performance);
    performance.getEntriesByName=(name,type)=>name==='first-contentful-paint'?[]:entries(name,type);
  });
  await freeze(page);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading',{name:'Fresh Halal Cuts for Your Kitchen'})).toBeVisible();
  const css=page.locator('head link[rel="stylesheet"][href*="dialogs."]');
  const add=page.getByRole('button',{name:'Add Mutton with bone',exact:true});
  await page.clock.runFor(64);
  await expect(css).toHaveCount(0);
  await expect(add).toBeDisabled();
  await page.clock.runFor(80);
  await expect(css).toHaveCount(1);
  await expect(add).toBeEnabled();
});
