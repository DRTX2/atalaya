'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const EVERY_MS = 10_000;

/** Re-renders the page's server data while the tab is visible. Pausing keeps a page still for reading. */
export function LiveRefresh() {
  const router = useRouter();
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => { if (!document.hidden) router.refresh(); }, EVERY_MS);
    return () => clearInterval(timer);
  }, [on, router]);
  return <button type="button" className="live" aria-pressed={on} onClick={() => setOn(!on)} title={on ? 'Updates every 10 seconds. Select to pause.' : 'Paused. Select to resume.'}>{on ? 'Live' : 'Paused'}</button>;
}
