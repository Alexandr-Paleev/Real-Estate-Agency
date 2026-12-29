import { useSyncExternalStore } from 'react';

const KEY = 'list-filters';

/** Keeps the list's filters, as in its address, until the tab is closed. */
export function rememberFilters(query: string) {
  try {
    sessionStorage.setItem(KEY, query);
  } catch {
    // The browser forbids the site to store anything: no filters are kept.
  }
}

const read = () => {
  try {
    return sessionStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
};

const subscribe = () => () => undefined;

/** The filters the visitor left in the list. The server does not know them. */
export const useListFilters = () =>
  useSyncExternalStore(subscribe, read, () => '');
