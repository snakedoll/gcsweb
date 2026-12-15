'use client';

import { useSearchParams } from 'next/navigation';
import { useSyncExternalStore } from 'react';

const queryChanged = 'seller:querychange';

function subscribe(onChange: () => void) {
  window.addEventListener(queryChanged, onChange);
  window.addEventListener('popstate', onChange);
  return () => {
    window.removeEventListener(queryChanged, onChange);
    window.removeEventListener('popstate', onChange);
  };
}

function getSearch() {
  return window.location.search.slice(1);
}

export function useSellerQuery() {
  const nextParams = useSearchParams();
  // Next observes navigation and provides the hydration snapshot. Native history
  // writes also notify immediately so controlled inputs stay in sync while typing.
  const search = useSyncExternalStore(subscribe, getSearch, () => nextParams?.toString() ?? '');
  return new URLSearchParams(search);
}

export function replaceSellerQuery(changes: Record<string, string | null>) {
  const url = new URL(window.location.href);
  const previous = url.search;
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
  }
  if (url.search === previous) return;
  // Next patches replaceState to update useSearchParams without fetching the route.
  // Copy caller state but let Next manage its own router markers.
  const state = { ...window.history.state };
  delete state.__NA;
  delete state._N;
  window.history.replaceState(state, '', url);
  window.dispatchEvent(new Event(queryChanged));
}

export function sellerPageParam(value: string | null) {
  if (!value || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}
