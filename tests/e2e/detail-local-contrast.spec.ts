import {test,expect} from '@playwright/test';

test('local cut names have AA contrast on the real detail header',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  for(const id of ['boneless','leg','liver']){
    await page.locator('.product-card[data-product="'+id+'"] .cut-visual').click();
    const dialog=page.getByRole('dialog');
    await expect(dialog).toHaveCSS('opacity','1');
    const local=dialog.locator('[data-role="detail-local"]');
    await expect(local).toBeVisible();
    const ratio=await local.evaluate(el=>{
      const rgb=(value:string)=>value.match(/[\d.]+/g)!.slice(0,3).map(Number);
      const luminance=(values:number[])=>values.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
      const text=luminance(rgb(getComputedStyle(el).color));
      const background=luminance(rgb(getComputedStyle(el.closest('.sheet-head')!).backgroundColor));
      return (Math.max(text,background)+.05)/(Math.min(text,background)+.05);
    });
    expect(ratio,'Local name must meet WCAG AA for normal text').toBeGreaterThanOrEqual(4.5);
    await dialog.getByRole('button',{name:'Close cut details'}).click();
  }
});
