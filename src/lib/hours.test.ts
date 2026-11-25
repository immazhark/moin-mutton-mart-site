import { describe, expect, it } from 'vitest';
import { shopStatus } from './hours';

// 03:30 UTC = 09:00 IST; 15:30 UTC = 21:00 IST.
describe('shopStatus', () => {
  it('opens at 9 AM IST', () => {
    expect(shopStatus(new Date('2026-11-26T03:29:00Z')).open).toBe(false);
    expect(shopStatus(new Date('2026-11-26T03:30:00Z')).open).toBe(true);
  });
  it('closes at 9 PM IST', () => {
    expect(shopStatus(new Date('2026-11-26T15:29:00Z')).open).toBe(true);
    expect(shopStatus(new Date('2026-11-26T15:30:00Z')).open).toBe(false);
  });
});
