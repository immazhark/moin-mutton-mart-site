import {test,expect} from '@playwright/test';

for(const from of ['dock','bar'] as const){
  test('review returns keyboard focus to '+from+' opener',async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.goto('/');
    await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
    const trigger=from==='dock'?page.getByRole('button',{name:'Basket, 1 item'}):page.getByRole('button',{name:'Review request'});
    await trigger.focus();
    await page.keyboard.press('Enter');
    const sheet=page.getByRole('dialog',{name:'Your request'});
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button',{name:'Close',exact:true})).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(sheet).not.toBeVisible();
    await expect(trigger).toBeFocused();
  });
}

test('emptying a review returns focus to usable search rather than a hidden opener',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Basket, 1 item'}).click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await sheet.getByRole('button',{name:'Remove Mutton with bone',exact:true}).click();
  await expect(sheet.getByText('Nothing selected yet.')).toBeVisible();
  await sheet.getByRole('button',{name:'Back to the counter'}).click();
  await expect(sheet).not.toBeVisible();
  await expect(page.getByRole('searchbox',{name:'Search the range'})).toBeFocused();
});
