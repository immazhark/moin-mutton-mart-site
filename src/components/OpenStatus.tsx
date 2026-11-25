import { useEffect, useState } from 'react';
import { shopStatus } from '../lib/hours';

// Static text first so the server and first client render match; the live state follows.
export default function OpenStatus() {
  const [s, setS] = useState<ReturnType<typeof shopStatus> | null>(null);
  useEffect(() => {
    const tick = () => setS(shopStatus(new Date()));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return (
    <p className="open-status" data-open={s ? String(s.open) : 'unknown'}>
      <span className="dot" aria-hidden="true" />
      {s ? s.label : 'Open daily · 9 AM to 9 PM'}
    </p>
  );
}
