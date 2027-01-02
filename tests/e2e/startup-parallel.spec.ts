import {test,expect} from '@playwright/test';

test('dialog CSS loads while the customer controller dependency is still pending',async({page})=>{
  let held=false;
  let dialogsRequested=false;
  let release:()=>void=()=>{};
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route(/\/_astro\/public-read\.[^/]+\.js$/,async route=>{
    held=true;
    await gate;
    await route.continue();
  });
  page.on('request',request=>{
    if(/\/_astro\/dialogs\.[^/]+\.css$/.test(new URL(request.url()).pathname))dialogsRequested=true;
  });
  try{
    await page.goto('/',{waitUntil:'commit'});
    await expect.poll(()=>held).toBe(true);
    await expect.poll(()=>dialogsRequested,{message:'Dialog CSS must not wait for the controller dependency graph'}).toBe(true);
    await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeDisabled();
  }finally{
    release();
    await page.waitForLoadState('load');
  }
  const add=page.getByRole('button',{name:'Add Mutton with bone',exact:true});
  await expect(add).toBeEnabled();
  await add.click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('a failed controller dependency keeps the direct-contact fallback and controls disabled',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route(/\/_astro\/public-read\.[^/]+\.js$/,route=>route.abort());
  await page.goto('/');
  await expect(page.locator('[data-role="status"]')).toHaveText('Shopping controls unavailable · call or message the shop to enquire.');
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeDisabled();
  await expect(page.getByRole('link',{name:'Ask on WhatsApp',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Call',exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});
