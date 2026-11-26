import { expect, test } from '@playwright/test';
import { open } from './helpers';

// Sign-in needs a real Firebase project (not provisioned), so only the safe, unconnected state can be tested here.
test('owner page says it is not connected and offers no sign-in or edit controls', async ({ page }) => {
  await open(page, '/admin/');
  await expect(page.getByRole('heading', { name: 'Manage shop' })).toBeVisible();
  await expect(page.getByText('not connected to a database yet')).toBeVisible();
  await expect(page.getByRole('button', { name: /sign in/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save changes' })).toHaveCount(0);
});
