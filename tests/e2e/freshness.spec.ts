import { expect, test, type Page } from '@playwright/test';
import { products } from '../../src/data/products';
import { defaultCatalogue, type Catalogue } from '../../src/lib/catalogue/schema';
import { toDocument } from '../../scripts/firestore-wire';
import { hydrated, open } from './helpers';

const FIXTURE = '**/__firestore/**';

/** Serves a per-test catalogue (or a failure) in place of the shared default fixture. */
async function serve(page: Page, edit: (c: Catalogue) => void, status = 200) {
  const c = structuredClone(defaultCatalogue(products, 1_000));
  edit(c);
  await page.route(FIXTURE, (route) =>
    status === 200 ? route.fulfill({ json: toDocument(c) }) : route.fulfill({ status, body: '{}' }));
}
const add = (page: Page, name: string) => page.getByRole('button', { name: `Add ${name}`, exact: true }).click();

test.beforeEach(({ page }) => {
  // A deliberately failing check logs one console error; that is expected in these tests only.
  page.on('pageerror', (e) => { throw e; });
});

test('hides disabled products and marks sold-out ones without an Add button', async ({ page }) => {
  await serve(page, (c) => { c.offers.kidney.enabled = false; c.offers.paya.availability = 'sold_out'; });
  await open(page);
  await expect(page.getByRole('heading', { name: 'Kidney', exact: true })).toHaveCount(0);
  const paya = page.locator('article', { has: page.getByRole('heading', { name: 'Paya', exact: true }) });
  await expect(paya.getByText('Sold out')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add Paya' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add Head', exact: true })).toBeEnabled();
});

test('uses the shop’s quantity options', async ({ page }) => {
  await serve(page, (c) => { Object.assign(c.offers['mutton-bone'], { minQty: 1000, stepQty: 500, maxQty: 1500 }); });
  await open(page);
  await add(page, 'Mutton with bone');
  const card = page.locator('article', { has: page.getByRole('heading', { name: 'Mutton with bone', exact: true }) });
  await expect(card.getByText('1 kg', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Increase Mutton with bone' }).first().click();
  await expect(card.getByText('1.5 kg', { exact: true })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Increase Mutton with bone' })).toBeDisabled();
});

test('when the shop is not taking requests, says so and offers no request link', async ({ page }) => {
  await serve(page, (c) => { c.acceptingRequests = false; });
  await open(page);
  await expect(page.getByText('not taking online requests')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add Head', exact: true })).toBeDisabled();
});

test('a basket from before a change must be reviewed before the WhatsApp link appears', async ({ page }) => {
  await open(page);
  await add(page, 'Paya');
  await add(page, 'Head');
  // The shop then marks Paya sold out; the customer returns to the same basket.
  await page.unroute(FIXTURE);
  await serve(page, (c) => { c.offers.paya.availability = 'sold_out'; });
  await page.reload();
  await hydrated(page);
  await page.getByRole('button', { name: 'Review request' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('Paya is not available right now and will be removed.')).toBeVisible();
  await expect(sheet.getByRole('link', { name: 'Continue on WhatsApp' })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Update my request' }).click();
  await expect(sheet.getByRole('link', { name: 'Continue on WhatsApp' })).toBeVisible();
  const text = new URL((await sheet.getByRole('link', { name: 'Continue on WhatsApp' }).getAttribute('href'))!).searchParams.get('text')!;
  expect(text).toContain('Head');
  expect(text).not.toContain('Paya');
});

test('when the availability check fails the request is explicitly unconfirmed, never stale', async ({ page }) => {
  await serve(page, () => {}, 503);
  await open(page);
  await add(page, 'Head');
  await page.getByRole('button', { name: 'Review request' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('Could not check today’s availability')).toBeVisible();
  await expect(sheet.getByRole('link', { name: 'Continue on WhatsApp' })).toBeVisible();
});

test('an old check must be repeated before the link is offered', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await add(page, 'Head');
  await page.clock.fastForward(61_000);
  await page.getByRole('button', { name: 'Review request' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('link', { name: 'Continue on WhatsApp' })).toBeVisible({ timeout: 10_000 });
});
