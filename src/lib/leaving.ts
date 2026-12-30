import { flushSync } from 'react-dom';

// What must be gone before its page leaves the screen, like a pop-up: it lies outside the page, so it would stay behind.
const open = new Set<() => void>();

export function closeBeforeLeaving(close: () => void) {
  open.add(close);
  return () => {
    open.delete(close);
  };
}

// Added as soon as the site's code runs, so that it comes before the router's own: the browser calls them in that order.
window.addEventListener('popstate', () => {
  if (open.size > 0) flushSync(() => open.forEach(close => close()));
});
