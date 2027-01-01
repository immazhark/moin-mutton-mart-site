import { test, expect } from '@playwright/test';
import {cutNote} from '../support/cut-note';

for (const width of [320, 360, 390, 430, 1280]) {
  test(`request journey and no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 850 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Choose your cuts' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await page.getByRole('group',{name:'Categories'}).getByRole('button',{name:/^Chicken\b/}).click();
    await expect(page.getByRole('heading', { name: 'Mutton with bone', exact: true })).toHaveCount(0);
    await page.getByRole('group',{name:'Categories'}).getByRole('button',{name:/^All\b/}).click();
    await page.getByLabel('Search the range').fill('paya');
    await expect(page.getByRole('heading', { name: 'Paya' })).toBeVisible();
    await page.getByLabel('Search the range').fill('');

    await page.getByRole('button', { name: 'Add Mutton with bone', exact: true }).click();
    await page.getByRole('button', { name: 'Increase Mutton with bone', exact: true }).click();
    await page.getByRole('button', { name: 'Review request' }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText('1 kg', { exact: true })).toBeVisible();
    await (await cutNote(sheet)).fill('Medium curry pieces');
    await sheet.getByRole('button', { name: 'Pickup Collect at the Mallepally counter', exact: true }).click();
    await sheet.getByRole('button',{name:'Check rates and availability'}).click();
    const fallback=sheet.getByRole('link',{name:'Continue with unpriced enquiry'});
    await expect(fallback).toBeVisible();
    const url = await fallback.getAttribute('href');
    expect(new URL(url!).pathname).toBe('/918143730054');
    const text = new URL(url!).searchParams.get('text')!;
    expect(text).toContain('Cut: Medium curry pieces');
    expect(text).toContain('Pickup chahiye.');

    await page.keyboard.press('Escape');
    await expect(sheet).not.toBeVisible();
    await expect(page.getByRole('button', { name: 'Review request' })).toBeFocused();

    await page.getByRole('button', { name: 'Review request' }).click();
    await page.goBack(); // Back closes the sheet and keeps the basket
    await expect(sheet).not.toBeVisible();
    await expect(page.getByRole('button', { name: 'Review request' })).toBeVisible();

    await page.getByRole('button', { name: 'Review request' }).click();
    await sheet.getByRole('button', { name: 'Remove Mutton with bone' }).click();
    await expect(sheet.getByText('Your basket is empty')).toBeVisible();
  });
}

test('review Back, Forward, repeated close and final-item removal keep focus usable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Mutton with bone', exact: true }).click();
  const opener = page.getByRole('button', { name: 'Review request' });
  const sheet = page.getByRole('dialog');
  await opener.click();
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).not.toBeVisible();
  await expect(opener).toBeFocused();
  await page.goForward();
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(sheet).not.toBeVisible();
  await opener.click();
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Remove Mutton with bone' }).click();
  await expect(sheet.getByText('Your basket is empty')).toBeVisible();
  await sheet.getByRole('button', { name: 'Browse cuts' }).click();
  await expect(sheet).not.toBeVisible();
  await expect(page.getByRole('heading',{name:'Choose your cuts'})).toBeFocused();
  await expect(page.locator('body')).not.toHaveClass(/sheet-open/);
  await page.goForward();
  await expect(sheet).not.toBeVisible();
});

test('editing during a clipboard write invalidates its feedback', async ({ page }) => {
  await page.addInitScript(() => {
    let complete: (() => void) | undefined;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: () => new Promise<void>((resolve) => { complete = resolve; }),
    } });
    window.addEventListener('moin-test-finish-copy', () => complete?.());
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Mutton with bone', exact: true }).click();
  await page.getByRole('button', { name: 'Review request' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: 'Copy request', exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Copying…' })).toBeDisabled();
  await (await cutNote(sheet)).fill('Small pieces');
  await page.evaluate(() => window.dispatchEvent(new Event('moin-test-finish-copy')));
  await expect(sheet.getByRole('button', { name: 'Copy request', exact: true })).toBeEnabled();
  await expect(sheet.getByRole('status', { name: 'Clipboard status' })).not.toContainText('Copied.');
  await sheet.getByRole('button', { name: 'Copy request', exact: true }).click();
  await page.evaluate(() => window.dispatchEvent(new Event('moin-test-finish-copy')));
  await expect(sheet.getByRole('status', { name: 'Clipboard status' })).toContainText('Copied.');
  await (await cutNote(sheet)).fill('Large pieces');
  await expect(sheet.getByRole('status', { name: 'Clipboard status' })).not.toContainText('Copied.');
});

test('expired basket is removed rather than restored', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('moin-request-v2', JSON.stringify({ version: 2, startedAt: Date.now() - 25 * 60 * 60 * 1000, items: [{ productId: 'mutton-bone', quantity: 500 }] }));
  });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('moin-request-v2'))).toBeNull();
  await expect(page.getByRole('button', { name: 'Review request' })).toHaveCount(0);
});

test('editing invalidates a previously checked unpriced handoff',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog');
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  await expect(sheet.getByRole('link',{name:'Continue with unpriced enquiry'})).toBeVisible();
  await (await cutNote(sheet)).fill('Thin slices');
  await expect(sheet.getByRole('link',{name:'Continue with unpriced enquiry'})).toHaveCount(0);
  await (await cutNote(sheet)).fill('');
  await expect(sheet.getByRole('link',{name:'Continue with unpriced enquiry'})).toHaveCount(0);
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  await expect(sheet.getByRole('link',{name:'Continue with unpriced enquiry'})).toBeVisible();
});

test('handoff approval expires without polling',async({page})=>{
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog');
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  await expect(sheet.getByRole('link',{name:'Continue with unpriced enquiry'})).toBeVisible();
  await page.clock.fastForward(15001);
  await expect(sheet.getByRole('link',{name:'Continue with unpriced enquiry'})).toHaveCount(0);
  await expect(sheet.getByRole('button',{name:'Check rates and availability'})).toBeEnabled();
});

test('handoff grant is scoped to one open review and every raw edit',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  const open=page.getByRole('button',{name:'Review request'});
  await open.click();
  const sheet=page.getByRole('dialog');
  const check=sheet.getByRole('button',{name:'Check rates and availability'});
  const link=sheet.getByRole('link',{name:'Continue with unpriced enquiry'});
  await check.click();await expect(link).toBeVisible();
  await sheet.getByRole('button',{name:'Close',exact:true}).click();
  await expect(sheet).not.toBeVisible();
  await open.click();
  await expect(link).toHaveCount(0);
  await check.click();await expect(link).toBeVisible();
  await (await cutNote(sheet)).fill(' ');
  await expect(link).toHaveCount(0);
  await check.click();await expect(link).toBeVisible();
  await page.goBack();await expect(sheet).not.toBeVisible();
  await page.goForward();await expect(sheet).toBeVisible();
  await expect(link).toHaveCount(0);
});

test('after opening WhatsApp the sheet says the request is not yet sent or confirmed, and editing clears it',async({page,context})=>{
  await context.route('https://wa.me/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<title>WhatsApp stub</title>'}));
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog');
  await sheet.getByRole('button',{name:'Check rates and availability'}).click();
  const link=sheet.getByRole('link',{name:'Continue with unpriced enquiry'});
  await expect(sheet.locator('.review-stage')).toHaveAttribute('data-stage','ready');
  const popup=context.waitForEvent('page');
  await link.click();
  await (await popup).close();
  const stage=sheet.locator('.review-stage');
  await expect(stage).toHaveAttribute('data-stage','handoff');
  await expect(stage).toHaveText('Continue in WhatsApp');
  await expect(stage.locator('.ready-check')).toBeHidden();
  const note=sheet.getByRole('status').filter({hasText:'only sent when you press send'});
  await expect(note).toBeVisible();
  await expect(note).toContainText('has not confirmed');
  await expect(note).toHaveAttribute('data-kind','handoff');
  await expect(note).toHaveCSS('border-top-width','1px');
  await expect(note).toHaveCSS('background-color','rgb(255, 248, 236)');
  await expect(sheet.getByText(/order (is )?confirmed|order placed|on its way/i)).toHaveCount(0);
  await (await cutNote(sheet)).fill('Thin slices');
  await expect(note).toBeHidden();
  await expect(stage).toHaveAttribute('data-stage','review');
  await expect(stage).toHaveText('Review your selection');
  await expect(sheet.getByRole('button',{name:'Check rates and availability'})).toBeVisible();
});


test('product artwork buttons name the cut and the kind of picture', async ({page}) => {
  await page.goto('/');
  const buttons = page.locator('.product-card [data-action="detail"]');
  await expect(buttons).toHaveCount(18);
  for (const control of await buttons.all()) {
    const card = control.locator('..');
    const product = (await card.getByRole('heading').innerText()).trim();
    const temporary = ['brain','boneless-chicken','boti'].includes((await card.getAttribute('data-product'))!);
    await expect(control).toHaveAccessibleName('View '+product+' — '+(temporary?'Representative image':'Product photo'));
    // No caption on the picture, so no visible word is missing from the name.
    await expect(control).toHaveText('');
  }
});

test('fulfilment controls expose visible names and descriptions', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  for (const [name, description] of [['Pickup','Collect at the Mallepally counter'],['Delivery','Ask the shop if it can deliver to you'],['Not sure yet','Decide with the shop on WhatsApp']]) {
    const fullName = name+' '+description;
    const control = page.getByRole('button',{name:fullName,exact:true});
    await expect(control).toHaveAccessibleName(fullName);
  }
});

test('kidney starts at two, allows one-piece additions and removes below the minimum',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Add Kidney',exact:true}).click();
  const card=page.locator('.product-card[data-product="kidney"]');
  await expect(card.locator('output')).toHaveText('2 pieces');
  await card.getByRole('button',{name:'Increase Kidney',exact:true}).click();
  await expect(card.locator('output')).toHaveText('3 pieces');
  await card.getByRole('button',{name:'Reduce Kidney',exact:true}).click();
  await expect(card.locator('output')).toHaveText('2 pieces');
  await card.getByRole('button',{name:'Reduce Kidney',exact:true}).click();
  await expect(card.getByRole('button',{name:'Add Kidney',exact:true})).toBeVisible();
  await card.locator('.cut-visual').click();
  const detail=page.getByRole('dialog',{name:'Kidney',exact:true});
  await expect(detail.getByRole('button',{name:'2 pieces',exact:true})).toBeVisible();
  await expect(detail.getByRole('button',{name:'1 piece',exact:true})).toHaveCount(0);
  await detail.getByRole('button',{name:'3 pieces',exact:true}).click();
  await detail.getByRole('button',{name:'Add 3 pieces to basket',exact:true}).click();
  await expect(card.locator('output')).toHaveText('3 pieces');
  await page.getByRole('button',{name:'Review request'}).click();
  const review=page.getByRole('dialog');
  await expect(review.locator('output')).toHaveText('3 pieces');
  await review.getByRole('button',{name:'Check rates and availability'}).click();
  const link=review.getByRole('link',{name:'Continue with unpriced enquiry'});
  await expect(link).toBeVisible();
  expect(new URL((await link.getAttribute('href'))!).searchParams.get('text')).toContain('Quantity: 3 pieces');
});

test('leg requests use weight and preserve the unit in the reviewed message',async({page})=>{
  await page.goto('/');
  const card=page.locator('.product-card[data-product="leg"]');
  await card.getByRole('button',{name:'Add Mutton leg piece',exact:true}).click();
  await expect(card.locator('output')).toHaveText('500 g');
  await card.getByRole('button',{name:'Increase Mutton leg piece',exact:true}).click();
  await expect(card.locator('output')).toHaveText('1 kg');
  await page.getByRole('button',{name:'Review request'}).click();
  const review=page.getByRole('dialog');
  await review.getByRole('button',{name:'Check rates and availability'}).click();
  const link=review.getByRole('link',{name:'Continue with unpriced enquiry'});
  await expect(link).toBeVisible();
  expect(new URL((await link.getAttribute('href'))!).searchParams.get('text')).toContain('Quantity: 1 kg');
});
