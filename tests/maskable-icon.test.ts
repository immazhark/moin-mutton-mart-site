import {readFileSync,existsSync} from 'node:fs';
import {expect,test} from 'vitest';
test('manifest declares a maskable icon that exists on disk',()=>{
  const src=readFileSync('src/pages/manifest.webmanifest.ts','utf8');
  expect(src).toContain("purpose:'maskable'");
  expect(existsSync('public/images/icon-maskable-512.png')).toBe(true);
});
