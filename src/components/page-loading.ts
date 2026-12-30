import { projectsArray } from '@/components/playground/grid-data';

// What the loading screen knows about each open page. The page slot and the project page report it; the loading screen
// listens. Kept outside React, because they sit in different branches of a page.

type PageStatus = {
  page: 'loading' | 'ready' | 'failed'; // its code has arrived and is mounted
  picture: 'none' | 'loading' | 'ready' | 'failed'; // the first picture on it
};

const NOT_YET: PageStatus = { page: 'loading', picture: 'none' };
const pages = new Map<string, PageStatus>();
const listeners = new Set<() => void>();

export const getPageStatus = (path: string) => pages.get(path) ?? NOT_YET;

export function reportPage(path: string, change: Partial<PageStatus>) {
  pages.set(path, { ...getPageStatus(path), ...change });
  listeners.forEach(notify => notify());
}

/** For a page that was closed. */
export const forgetPage = (path: string) => void pages.delete(path);

export function onPageStatus(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** Whether a loading screen covers the page in front, until it starts to lift. */
export const isLoadingShown = () => document.querySelector('.boot-load:not([data-leaving])') !== null;

/** Reports when a page's first picture can be painted. Watches the page's own image, so nothing is downloaded for it. */
export function watchPicture(path: string, image: HTMLImageElement | null) {
  if (!image) return;
  let gone = false;
  const report = (picture: PageStatus['picture']) => {
    if (!gone) reportPage(path, { picture });
  };
  report('loading');
  image.decode().then(
    () => report('ready'),
    // Also rejected when the browser swaps to another size of the same picture.
    () => report(image.complete && image.naturalWidth > 0 ? 'ready' : 'failed')
  );
  return () => {
    report('none');
    gone = true;
  };
}

/** The project an address shows, if it shows one. */
export function projectAt(path: string) {
  const id = /^\/projects\/([^/]+)/.exec(path)?.[1];
  return projectsArray.find(p => String(p.id) === id);
}

// --- This visit ----------------------------------------------------------------------------------------------------

const STARTED = 'visitStarted';
const OPENED = 'openedProjects';

function read(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null; // storage is blocked: every page load is a new visit
  }
}

function write(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // nothing to remember it in
  }
}

const opened = new Set(read(OPENED)?.split(','));

export const wasOpened = (id: number) => opened.has(String(id));

export function markOpened(id: number) {
  if (wasOpened(id)) return;
  opened.add(String(id));
  write(OPENED, [...opened].join(','));
}

/** Whether this page load is the start of the visit, not a reload. Read once, when the site starts. */
export const visitStartsHere = read(STARTED) === null;
write(STARTED, 'true');
