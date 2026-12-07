import {readFileSync,existsSync} from 'node:fs';
import {expect,test} from 'vitest';
test('manifest declares a maskable icon that exists on disk',()=>{
  const src=readFileSync('src/pages/manifest.webmanifest.ts','utf8');
  expect(src).toContain("purpose:'maskable'");
  expect(existsSync('public/images/icon-maskable-512.png')).toBe(true);
});
import {hoursSpec,shop} from '../src/data/shop';
test('schema hours derive from the schedule and honour exceptions',()=>{
  const h=shop.hours!;
  const base=hoursSpec(h) as any[];
  expect(base).toHaveLength(1);
  expect(base[0]).toMatchObject({opens:'09:00',closes:'21:00'});
  const x=hoursSpec({...h,exceptions:{'2026-12-25':[]}}) as any[];
  expect(x.at(-1)).toMatchObject({validFrom:'2026-12-25',validThrough:'2026-12-25',opens:'00:00',closes:'00:00'});
});
