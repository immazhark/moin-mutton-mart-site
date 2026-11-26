import type { Page } from '@playwright/test';
import { products } from '../../src/data/products';
import { defaultCatalogue, type Catalogue } from '../../src/lib/catalogue/schema';
import { toDocument } from '../../scripts/firestore-wire';

/** The page is server-rendered, so buttons are visible before React attaches. Wait until every island has hydrated. */
export async function hydrated(page: Page) {
  await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

export async function open(page: Page, path = '/') {
  await page.goto(path);
  await hydrated(page);
}

/** Serves a per-test catalogue (or an HTTP failure) in place of the shared default fixture. Call before navigating. */
export async function serve(page: Page, edit: (c: Catalogue) => void, status = 200) {
  const c = structuredClone(defaultCatalogue(products, 1_000));
  edit(c);
  await page.route('**/__firestore/**', (route) =>
    status === 200 ? route.fulfill({ json: toDocument(c) }) : route.fulfill({ status, body: '{}' }));
}
