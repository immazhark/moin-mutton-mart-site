/** Shop hours as given by the owner: every day, 9 AM to 9 PM, India time. */
export const OPEN_HOUR = 9;
export const CLOSE_HOUR = 21;

export function shopStatus(now: Date): { open: boolean; label: string } {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(now)) % 24;
  return hour >= OPEN_HOUR && hour < CLOSE_HOUR
    ? { open: true, label: 'Open now · until 9 PM' }
    : { open: false, label: 'Closed now · opens 9 AM' };
}
