'use client';
import { useEffect, useState } from 'react';

// Patch history.pushState/replaceState ONCE so client-side <Link> navigation
// (which does NOT fire popstate) still notifies listeners. Without this, clicking
// "Clothes" while already on /products?category=shoes kept the old query params
// and the product list never changed.
// NOTE: the event is dispatched in a microtask because Next.js writes the URL
// from inside a useInsertionEffect (HistoryUpdater) - a synchronous dispatch
// would schedule React updates inside that effect and React 19 warns about it.
if (typeof window !== 'undefined' && !window.__bazaarlyHistoryPatched) {
  window.__bazaarlyHistoryPatched = true;
  const notify = () => queueMicrotask(() => window.dispatchEvent(new Event('locationchange')));
  const wrap = name => {
    const orig = window.history[name];
    window.history[name] = function (...args) {
      const result = orig.apply(this, args);
      notify();
      return result;
    };
  };
  wrap('pushState');
  wrap('replaceState');
  window.addEventListener('popstate', notify);
}

// Reads window.location.search and updates on EVERY navigation (Link clicks,
// back/forward, router.push) without useSearchParams (avoids Suspense requirements).
export function useQuery() {
  const [qs, setQs] = useState({});
  useEffect(() => {
    const read = () => setQs(Object.fromEntries(new URLSearchParams(window.location.search).entries()));
    read();
    window.addEventListener('locationchange', read);
    return () => window.removeEventListener('locationchange', read);
  }, []);
  return qs;
}
