'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    __sipramPreloaded?: boolean;
  }
}

export function PagePreloader() {
  useEffect(() => {
    window.__sipramPreloaded = true;
    window.dispatchEvent(new CustomEvent('sipram:loaded'));
  }, []);

  return null;
}
