import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { open, serve } from './helpers';

const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
};
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

for (const width of [320, 390, 1280]) {
  test.describe(`live states at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test('sold out, hidden and not-accepting banners are accessible and do not overflow', async ({ page }) => {
      await serve(page, (c) => { c.offers.kidney.enabled = false; c.offers.paya.availability = 'sold_out'; c.acceptingRequests = false; });
      await open(page);
      await expect(page.getByText('not taking online requests')).toBeVisible();
      expect(await axe(page)).toEqual([]);
      expect(await noOverflow(page)).toBe(true);
    });

    test('changed-basket review and failed-check notice are accessible', async ({ page }) => {
      await open(page);
      await page.getByRole('button', { name: 'Add Paya', exact: true }).click();
      await page.getByRole('button', { name: 'Add Head', exact: true }).click();
      await page.unroute('**/__firestore/**');
      await serve(page, (c) => { c.offers.paya.availability = 'sold_out'; });
      await page.reload();
      await open(page);
      await page.getByRole('button', { name: 'Review request' }).click();
      await expect(page.getByRole('button', { name: 'Update my request' })).toBeVisible();
      expect(await axe(page)).toEqual([]);
      expect(await noOverflow(page)).toBe(true);
      await page.getByRole('button', { name: 'Update my request' }).click();
      await expect(page.getByRole('link', { name: 'Continue on WhatsApp' })).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });

    test('failed availability check is accessible', async ({ page }) => {
      await serve(page, () => {}, 503);
      await open(page);
      await page.getByRole('button', { name: 'Add Head', exact: true }).click();
      await page.getByRole('button', { name: 'Review request' }).click();
      await expect(page.getByText('Could not check today’s availability')).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });
  });
}

// WCAG 1.4.10 reflow: 400% zoom on a 1280px window is a 320px-wide layout; 256px is the stricter check.
test('reflows without horizontal scrolling down to 256px', async ({ page }) => {
  await page.setViewportSize({ width: 256, height: 700 });
  await open(page);
  expect(await noOverflow(page)).toBe(true);
  await page.getByRole('button', { name: 'Add Paya', exact: true }).click();
  await page.getByRole('button', { name: 'Review request' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
});
