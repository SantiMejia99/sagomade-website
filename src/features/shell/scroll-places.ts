import { useEffect, useLayoutEffect, useRef } from 'react';
import { getPageStatus, onPageStatus } from '@/components/page-loading';
import { HOME } from './pages-state';

// Every full page scrolls the document, one at a time, and a window scrolls by itself. Where each was is kept here, and put back before it is seen again.

const places = new Map<string, number>();

export const placeOf = (path: string) => places.get(path) ?? 0;
/** For a page that is not the document's to scroll. */
export const keepPlace = (path: string, top: number) => {
  if (isThere(path)) places.set(path, Math.max(0, top));
};
export const forgetPlace = (path: string) => void places.delete(path);

const isThere = (path: string) => path === HOME || getPageStatus(path).page === 'ready';

/** `path`: the page the document shows now. */
export function useScrollPlaces(path: string) {
  const shown = useRef(path);

  useEffect(() => {
    const save = () => {
      // While a page is not there yet, the document is too short for its place.
      if (isThere(shown.current)) places.set(shown.current, Math.max(0, window.scrollY));
    };
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, []);

  useLayoutEffect(() => {
    if (shown.current === path) return; // the first page: the browser puts a reloaded one back itself
    shown.current = path;
    const restore = () => {
      window.scrollTo({ top: placeOf(path), behavior: 'instant' });
    };
    if (isThere(path)) {
      restore();
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    const stop = onPageStatus(() => {
      if (!isThere(path)) return;
      stop();
      restore();
    });
    return stop;
  }, [path]);

  // From the first touch on, back and forward are ours to scroll. Before that, and for the next reload, the browser's.
  useEffect(() => {
    const ours = () => (window.history.scrollRestoration = 'manual');
    const browsers = () => (window.history.scrollRestoration = 'auto');
    const first = ['pointerdown', 'keydown', 'wheel', 'popstate'] as const;
    for (const type of first) window.addEventListener(type, ours, { capture: true, passive: true });
    window.addEventListener('pagehide', browsers);
    return () => {
      for (const type of first) window.removeEventListener(type, ours, { capture: true });
      window.removeEventListener('pagehide', browsers);
    };
  }, []);
}
