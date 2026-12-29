import type {Locator,Page} from '@playwright/test';

/** The per-cut note field, opened first when its disclosure is still closed. */
export async function cutNote(scope:Locator|Page){
  const input=scope.getByLabel('Cut or preparation (optional)');
  await input.waitFor({state:'attached'});
  if(!await input.isVisible())await scope.locator('.cut-note > summary').click();
  return input;
}
