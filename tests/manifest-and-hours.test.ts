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
import {minutesToClose,openingStatus} from '../src/lib/shop/hours';
test('status pill inputs use Asia/Kolkata, never the visitor clock',()=>{
  const h=shop.hours!;
  // 20:30 IST = 15:00 UTC: open, 30 minutes to close (closing soon < 45).
  expect(minutesToClose(h,new Date('2026-12-10T15:00:00Z'))).toBe(30);
  // 10:00 IST = 04:30 UTC: open, 660 minutes left.
  expect(minutesToClose(h,new Date('2026-12-10T04:30:00Z'))).toBe(660);
  // 22:00 IST: closed, so no countdown.
  expect(openingStatus(h,new Date('2026-12-10T16:30:00Z'))).toBe('closed');
  expect(minutesToClose(h,new Date('2026-12-10T16:30:00Z'))).toBeNull();
  expect(minutesToClose(null,new Date())).toBeNull();
});
test('opening hours are 09:00 inclusive to 21:00 exclusive, IST',()=>{
  const h=shop.hours!;
  // IST is UTC+05:30, no daylight saving.
  expect(openingStatus(h,new Date('2026-12-10T03:29:59Z'))).toBe('closed'); // 08:59:59
  expect(openingStatus(h,new Date('2026-12-10T03:30:00Z'))).toBe('open');   // 09:00
  expect(minutesToClose(h,new Date('2026-12-10T03:30:00Z'))).toBe(720);
  expect(openingStatus(h,new Date('2026-12-10T15:29:00Z'))).toBe('open');   // 20:59
  expect(minutesToClose(h,new Date('2026-12-10T15:29:59Z'))).toBe(1);       // 20:59:59
  expect(openingStatus(h,new Date('2026-12-10T15:30:00Z'))).toBe('closed'); // 21:00
  expect(minutesToClose(h,new Date('2026-12-10T15:30:00Z'))).toBeNull();
});
