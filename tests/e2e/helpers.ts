import type { Page } from '@playwright/test';

/** The page is server-rendered, so buttons are visible before React attaches. Wait until every island has hydrated. */
export async function hydrated(page: Page) {
  await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

export async function open(page: Page, path = '/') {
  await page.goto(path);
  await hydrated(page);
}
