import {test,expect} from '@playwright/test';

test('cut atlas selects a zone by pointer and keyboard and adds the matching cut',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const add=page.getByRole('button',{name:'Add Mutton neck',exact:true});
  await expect(add).toBeEnabled();
  await page.locator('#atlas').evaluate(el=>el.parentElement!.scrollIntoView());
  const neck=page.getByRole('button',{name:'Gardan, the neck'});
  await expect(neck).toBeVisible();
  await neck.focus();
  await page.keyboard.press('Enter');
  await expect(neck).toHaveAttribute('aria-pressed','true');
  const pick=page.locator('[data-role=atlas-pick]');
  await expect(pick).toBeVisible();
  await expect(pick.locator('[data-role=pick-name]')).toHaveText('Mutton neck');
  await pick.getByRole('button',{name:/Add/}).click();
  await expect(page.locator('.product-card[data-product=neck] .stepper, .product-card[data-product=neck] [data-action=decrease]').first()).toBeVisible();
  await page.locator('#z-paya path').first().click();
  await expect(neck).toHaveAttribute('aria-pressed','false');
  await expect(pick.locator('[data-role=pick-name]')).toContainText('Paya');
});
