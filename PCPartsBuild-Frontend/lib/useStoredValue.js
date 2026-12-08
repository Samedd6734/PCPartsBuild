'use client';

import { useSyncExternalStore } from 'react';

/**
 * Reads a localStorage value in a hydration-safe way and keeps the component
 * in sync with storage events (other tabs and manual same-tab dispatches).
 */
export function useStoredValue(key, fallback = '') {
  const subscribe = (onStoreChange) => {
    window.addEventListener('storage', onStoreChange);
    return () => window.removeEventListener('storage', onStoreChange);
  };

  const getSnapshot = () => {
    try {
      return window.localStorage.getItem(key) || fallback;
    } catch {
      return fallback;
    }
  };

  return useSyncExternalStore(subscribe, getSnapshot, () => fallback);
}
