import {test,expect,type Page} from '@playwright/test';

// Actual pixels from the unconfigured, local preview only. No owner data or outbound requests.
async function capture(page:Page,name:string,selector?:string){
  if(selector){
    const element=page.locator(selector).first();
    await element.waitFor({state:'visible'});
    await element.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  }
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(async()=>{
    const images=Array.from(document.images).filter(i=>{const r=i.getBoundingClientRect();return i.currentSrc&&r.width>0&&r.bottom>0&&r.top<innerHeight;});
    await Promise.all(images.map(i=>i.decode().catch(()=>{})));
  });
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name).toBe(true);
  if(process.env.GITHUB_ACTIONS){
    const bytes=await page.screenshot({type:'jpeg',quality:43,animations:'disabled'});
    console.log('MOIN_REVIEW_'+name+' '+bytes.toString('base64'));
  }
}
for(const [width,height] of [[390,844],[1440,900]] as const){
  test('complete visual review, synthetic preview at '+width,async({page})=>{
    test.setTimeout(90000);
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/');
    await expect(page.locator('.product-body .add').first()).toBeEnabled();
    await capture(page,width+'_home');
    await capture(page,width+'_catalogue','#cut-range');
    const search=page.getByRole('searchbox',{name:'Search the range'});
    await search.fill('raan');
    await expect(page.locator('#p-leg')).toBeVisible();
    await search.press('Enter');
    await expect(page.locator('#p-leg')).toBeInViewport();
    await capture(page,width+'_search');
    await search.fill('');
    await capture(page,width+'_speciality','#p-liver');
    await capture(page,width+'_chicken','#p-live-chicken');
    await page.locator('#p-leg .cut-visual').click();
    await expect(page.getByRole('dialog',{name:'Mutton leg piece'})).toBeVisible();
    await capture(page,width+'_details');
    await page.getByRole('button',{name:'Close cut details'}).click();
    for(const id of ['leg','kidney','paya'])await page.locator('#p-'+id+' .add').click();
    await page.getByRole('button',{name:'Review request'}).click();
    await expect(page.locator('.line')).toHaveCount(3);
    await capture(page,width+'_basket');
    await page.getByText('Add a note (optional)',{exact:true}).click();
    await page.getByRole('textbox',{name:'Order note'}).fill('Test note');
    await capture(page,width+'_request_note');
    await page.getByRole('button',{name:'Check rates and availability'}).click();
    await expect(page.locator('#review-handoff')).toBeVisible();
    await capture(page,width+'_request_ready');
    await page.getByRole('button',{name:'Close',exact:true}).click();
    // No WhatsApp link is opened or message sent. Only local draft data was used.
    await page.locator('#atlas').scrollIntoViewIfNeeded();
    await expect(page.locator('.guide.live')).toBeVisible();
    await capture(page,width+'_atlas','#atlas');
    await page.getByLabel('Cooking a dish?').selectOption('Biryani');
    await expect(page.locator('.cut-list .rec')).toHaveCount(2);
    await capture(page,width+'_suggestions','.dishes');
    await capture(page,width+'_contact','#visit-title');
    await capture(page,width+'_faq','.order-guide');
    await capture(page,width+'_footer','.site-footer');
    await page.goto('/cuts/');
    await capture(page,width+'_standalone_guide');
    await page.goto('/privacy/');
    await capture(page,width+'_privacy');
    await page.goto('/404.html');
    await capture(page,width+'_404');
    await page.goto('/admin/');
    await expect(page.getByRole('heading',{name:'Owner access is not connected'})).toBeVisible();
    await capture(page,width+'_admin');
  });
}
