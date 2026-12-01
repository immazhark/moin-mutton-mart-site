import {test,expect} from '@playwright/test';
test('privacy control clears the saved basket and invalidates another open counter',async({page,context})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog');
  await sheet.getByRole('button',{name:'Delivery Ask the shop if it can deliver to you',exact:true}).click();
  await sheet.getByText('Add a note (optional)',{exact:true}).click();
  await sheet.getByLabel('Order note').fill('Private example note');
  await sheet.getByRole('button',{name:'Check latest rates & availability'}).click();
  await expect(sheet.getByRole('link',{name:'Continue as unpriced enquiry'})).toBeVisible();
  const privacy=await context.newPage();
  await privacy.goto('/privacy/');
  await privacy.getByRole('button',{name:'Clear saved basket',exact:true}).click();
  await expect(privacy.getByRole('status')).toContainText('Saved basket cleared');
  await expect.poll(()=>privacy.evaluate(()=>localStorage.getItem('moin-request-v2'))).toBeNull();
  await expect(sheet.getByText('Nothing selected yet.')).toBeVisible();
  await expect(sheet.getByRole('link',{name:'Continue as unpriced enquiry'})).toHaveCount(0);
  await sheet.getByRole('button',{name:'Back to the counter'}).click();
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(sheet.getByLabel('Order note')).toHaveValue('');
  await expect(sheet.getByRole('button',{name:'Not sure yet'})).toHaveAttribute('aria-pressed','true');
  await privacy.close();
});
test('removing the last item forgets order-level notes and fulfilment',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog');
  await sheet.getByRole('button',{name:'Delivery Ask the shop if it can deliver to you',exact:true}).click();
  await sheet.getByText('Add a note (optional)',{exact:true}).click();
  await sheet.getByLabel('Order note').fill('Old request note');
  await sheet.getByRole('button',{name:'Remove Mutton with bone'}).click();
  await sheet.getByRole('button',{name:'Back to the counter'}).click();
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(sheet.getByLabel('Order note')).toHaveValue('');
  await expect(sheet.getByRole('button',{name:'Not sure yet'})).toHaveAttribute('aria-pressed','true');
});

for(const newerDraft of [false,true]){
  test('open basket expires at its original deadline'+(newerDraft?' without deleting a newer tab draft':''),async({page,context})=>{
    await page.clock.install();
    await page.goto('/');
    await page.evaluate(()=>{
      localStorage.setItem('moin-request-v2',JSON.stringify({version:2,startedAt:Date.now()-86400000+30000,items:[{productId:'mutton-bone',quantity:500}]}));
    });
    await page.reload();
    await page.getByRole('button',{name:'Review request'}).click();
    const sheet=page.getByRole('dialog');
    await sheet.getByRole('button',{name:'Delivery Ask the shop if it can deliver to you',exact:true}).click();
    await sheet.getByText('Add a note (optional)',{exact:true}).click();
    await sheet.getByLabel('Order note').fill('Expired private note');
    await sheet.getByRole('button',{name:'Check latest rates & availability'}).click();
    await expect(sheet.getByRole('link',{name:'Continue as unpriced enquiry'})).toBeVisible();
    let fresh:string|null=null;
    if(newerDraft){
      const other=await context.newPage();
      await other.goto('/privacy/');
      fresh=await other.evaluate(()=>{
        const value=JSON.stringify({version:2,startedAt:Date.now(),items:[{productId:'mutton-bone',quantity:1000}]});
        localStorage.setItem('moin-request-v2',value);return value;
      });
      await other.close();
    }
    // No navigation, visibility change or edit is needed for expiry.
    await page.clock.fastForward(31000);
    await expect(sheet.getByText('Nothing selected yet.')).toBeVisible();
    await expect(sheet.getByRole('link',{name:'Continue as unpriced enquiry'})).toHaveCount(0);
    expect(await page.evaluate(()=>localStorage.getItem('moin-request-v2'))).toBe(fresh);
    await sheet.getByRole('button',{name:'Back to the counter'}).click();
    await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
    await page.getByRole('button',{name:'Review request'}).click();
    await expect(sheet.getByLabel('Order note')).toHaveValue('');
    await expect(sheet.getByRole('button',{name:'Not sure yet'})).toHaveAttribute('aria-pressed','true');
  });
}


// 500 is deliberately valid in the new gram contract: rejection must depend
// on the recorded/legacy unit, not merely on the numeric quantity.
for(const oldDraft of [
  {version:2,items:[{productId:'leg',quantity:500}]},
  {version:3,items:[{productId:'leg',quantity:500,unit:'piece'}]},
  {version:3,items:[{productId:'leg',quantity:1,unit:'piece'}]},
]){
  test('incompatible leg draft is discarded before a fresh 500 g request (v'+oldDraft.version+', '+oldDraft.items[0].quantity+')',async({page})=>{
    await page.goto('/');
    await page.evaluate(draft=>localStorage.setItem('moin-request-v2',JSON.stringify({...draft,startedAt:Date.now()})),oldDraft);
    await page.reload();
    await expect(page.getByText('Live rates unavailable · ask the shop')).toBeVisible();
    await expect(page.getByRole('button',{name:'Review request'})).toHaveCount(0);
    expect(await page.evaluate(()=>localStorage.getItem('moin-request-v2'))).toBeNull();
    await page.getByRole('button',{name:'Add Mutton leg piece',exact:true}).click();
    const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('moin-request-v2')??'null'));
    expect(stored.version).toBe(3);
    expect(stored.items).toEqual([{productId:'leg',quantity:500,unit:'g'}]);
    await page.reload();
    await expect(page.getByRole('button',{name:'Review request'})).toBeVisible();
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('moin-request-v2')??'null').items)).toEqual(stored.items);
  });
}
