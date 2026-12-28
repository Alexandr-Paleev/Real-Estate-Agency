import { useSyncExternalStore } from 'react';

const KEY = 'saved-properties';

// The event comes by itself from other tabs, and from toggle() in this one.
const subscribe = (onChange: () => void) => {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
};

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return ''; // The browser forbids the site to store anything.
  }
};

/** The visitor's saved properties. They stay in this browser. */
export function useSaved() {
  const ids = useSyncExternalStore(subscribe, read, () => '')
    .split(',')
    .filter(Boolean);

  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id];
    try {
      localStorage.setItem(KEY, next.join(','));
    } catch {
      return;
    }
    window.dispatchEvent(new Event('storage'));
  };

  return { ids, toggle };
}
