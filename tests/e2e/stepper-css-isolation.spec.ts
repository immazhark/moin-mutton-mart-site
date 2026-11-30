import {test,expect} from '@playwright/test';

test('runtime quantity controls do not add stepper layout to initial blocking CSS',async({page,request})=>{
  const response=await request.get('/');
  const html=await response.text();
  const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??'';
  const links=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(tag=>/rel=["']?stylesheet/.test(tag));
  expect(links.length).toBeGreaterThan(0);
  let css='';
  for(const tag of links){
    const href=tag.match(/href=["']([^"']+)["']/)?.[1]??tag.match(/href=([^\s>]+)/)?.[1];
    expect(href).toBeTruthy();
    css+=await (await request.get(href!)).text();
  }
  expect(css).not.toMatch(/\.stepper\s*\{[^}]*display\s*:\s*flex/);
  expect(css).not.toMatch(/\.stepper\s+output\s*\{[^}]*font-weight/);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  const stepper=page.locator('[data-product="mutton-bone"] .stepper').first();
  await expect(stepper).toHaveCSS('display','flex');
  const increase=stepper.getByRole('button',{name:'Increase Mutton with bone'});
  const rect=await increase.boundingBox();
  expect(rect?.width).toBeGreaterThanOrEqual(44);
  expect(rect?.height).toBeGreaterThanOrEqual(44);
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog').locator('.stepper')).toHaveCSS('display','flex');
  await expect(page.getByRole('dialog').locator('.stepper output')).toHaveCSS('font-weight','700');
});
