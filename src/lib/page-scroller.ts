import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';

/**
 * The element a page scrolls in. Null, the default, is the browser window; a page shown inside something smaller gets its
 * scroll container from a provider. Pages measure and scroll through this instead of assuming they own the screen.
 */
export const PageScrollerContext = createContext<HTMLElement | null>(null);

export const usePageScroller = () => useContext(PageScrollerContext);

/** Whether the page an element is in is the one in front. Keys are for that one only, also when others can be seen. */
export const isInFront = (el: Element | null) => !el?.closest('.shell-page:not([data-front])');

/**
 * How many of `steps` (ascending widths in px) the page has reached. For what CSS container queries cannot do. Renders
 * again only when a step is crossed, not on every pixel of a resize. `steps` must be a constant.
 */
export function usePageWidthStep(steps: readonly number[]): number {
  const scroller = usePageScroller();
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (scroller) {
        const observer = new ResizeObserver(onChange);
        observer.observe(scroller);
        return () => observer.disconnect();
      }
      window.addEventListener('resize', onChange);
      return () => window.removeEventListener('resize', onChange);
    },
    [scroller]
  );
  return useSyncExternalStore(subscribe, () => {
    const width = scroller ? scroller.clientWidth : window.innerWidth;
    return steps.filter(step => width >= step).length;
  });
}
