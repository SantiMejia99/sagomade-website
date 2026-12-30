import { useSyncExternalStore } from 'react';

// Whether the home's loading screen is up, for what waits until it is gone.
let showing = false;
const listeners = new Set<() => void>();

export function setIntroShowing(next: boolean) {
  showing = next;
  listeners.forEach(notify => notify());
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

export const useIntroShowing = () => useSyncExternalStore(subscribe, () => showing);
