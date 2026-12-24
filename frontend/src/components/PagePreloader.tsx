'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { JourneyPreloader } from './JourneyPreloader';

// Renders the blueprint lab-door loading screen once per session on `/`,
// and dispatches sipram:loaded immediately on all other routes so nothing blocks navigation.
export function PagePreloader() {
  const pathname = usePathname();
  const isHome = pathname === '/';

  useEffect(() => {
    if (!isHome && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sipram:loaded'));
    }
  }, [isHome]);

  if (!isHome) return null;
  return <JourneyPreloader />;
}
