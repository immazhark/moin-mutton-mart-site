// QA branch only. Walks the phone acceptance steps once. Usage: node qa/check.mjs BASE_URL [chromium|webkit]
import {chromium,webkit,devices} from '@playwright/test';
import assert from 'node:assert/strict';
const [base,engine='chromium']=process.argv.slice(2);
const browser=await {chromium,webkit}[engine].launch();
try{
  const page=await (await browser.newContext(devices[engine==='webkit'?'iPhone 13':'Pixel 7'])).newPage();
  page.setDefaultTimeout(10000);
  const foreign=[],errors=[];
  page.on('request',r=>{const u=new URL(r.url());if(u.protocol.startsWith('http')&&u.origin!==new URL(base).origin)foreign.push(r.url());});
  page.on('pageerror',e=>errors.push(e.message));
  const bar=page.getByRole('group',{name:'Save',exact:true}),review=page.getByRole('dialog');
  const list=page.getByRole('group',{name:"Today's rates"}),rate=i=>list.getByRole('textbox').nth(i);
  const save=()=>bar.getByRole('button',{name:'Save changes'}).click();
  const saved=n=>bar.getByText('Saved · revision '+n).waitFor();

  await page.goto(base+'/admin/?reset');
  await page.getByText('TEST COPY.').waitFor();
  await page.getByRole('button',{name:'Continue with Google'}).click();
  await saved(1);
  const values=await list.getByRole('textbox').evaluateAll(inputs=>inputs.map(i=>i.value));
  assert.equal(values.length,18);assert.equal(new Set(values).size,18);assert(values.every(Boolean));
  const units=await list.locator('label small').allTextContents();
  assert.equal(units.length,18);assert(units.every(u=>/^₹ per (kg|set|piece)$/.test(u)),units.join());
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'sideways scroll');

  await rate(0).fill('520');await rate(1).fill('51');
  await bar.getByText('2 unsaved changes').waitFor();
  await save();
  await review.getByText('Less than half of the old rate.').waitFor();
  const now=review.getByRole('button',{name:'Save now'});
  assert(await now.isDisabled());
  await review.getByRole('button',{name:'Back to editing'}).click();
  assert.equal(await rate(0).inputValue(),'520');
  await save();await review.getByRole('checkbox').check();await now.click();
  await saved(2);

  await page.getByText('Accept customer requests',{exact:true}).click();
  await page.getByText('Live now: closed',{exact:true}).waitFor();
  await page.getByText('Draft: open. Not saved.').waitFor();
  await save();assert(await now.isDisabled());
  await review.getByRole('checkbox').check();await now.click();
  await saved(3);await page.getByText('Live now: open',{exact:true}).waitFor();

  await page.getByRole('button',{name:'Campaigns',exact:true}).click();
  await page.getByRole('button',{name:'Add special'}).click();
  await page.getByRole('textbox',{name:'Special 1 headline'}).fill('Made-up headline');
  await page.getByRole('button',{name:'Publish specials'}).click();
  await bar.getByText('Saved · revision 1').waitFor();
  assert.equal(await page.getByRole('textbox',{name:'Special 1 headline'}).inputValue(),'Made-up headline');
  await page.getByRole('button',{name:'Inventory',exact:true}).click();

  await page.reload();await saved(3);
  assert.equal(await rate(1).inputValue(),'51.00');
  await page.goto(base+'/admin/?reset');
  await page.getByRole('button',{name:'Continue with Google'}).click();await saved(1);
  assert.deepEqual(foreign,[]);assert.deepEqual(errors,[]);
  console.log('PASS',engine,base);
}finally{await browser.close();}
