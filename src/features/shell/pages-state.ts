// Which pages are open, and which one is in front. The browser's address is the only source: every change goes through it,
// and visit() turns the new address into the new state. No imports, so that `node --test` can run it as it is.

/** Putting a page away, mostly the one in front, by one of its buttons. Travels with the navigation, as the history entry's state. */
export type Leave = { page: string; how: 'minimise' | 'close' };

export type Pages = {
  /** The page in front, or null for the home. */
  front: string | null;
  /** Every open page in the order it was opened, for the dock. */
  open: readonly string[];
  /** The same pages, the one last in front at the end. */
  recent: readonly string[];
  /** Those of them that are not minimised, front one last. */
  up: readonly string[];
  /** Those of them that are small windows, minimised or not. The others are full. */
  small: readonly string[];
};

export const NO_PAGES: Pages = { front: null, open: [], recent: [], up: [], small: [] };

export const HOME = '/';
const KNOWN = [HOME, '/about', '/contact'];

/** One spelling for each page: the router ignores case and a slash at the end. */
export const pathOf = (pathname: string) => pathname.replace(/(?<=.)\/+$/, '').toLowerCase();

/** The project an address names, whether it exists or not. */
export const projectIdOf = (path: string) => /^\/projects\/([^/]+)$/.exec(path)?.[1];

/** Whether an address leads to a page, and not to "not found". Only pages get a place in the dock. */
export function isPage(path: string, projectIds: readonly (string | number)[]) {
  const id = projectIdOf(path);
  return KNOWN.includes(path) || (id !== undefined && projectIds.some(p => String(p) === id));
}

const without = (list: readonly string[], path: string) => list.filter(p => p !== path);

/** The state once the address is `path`. `known` is isPage()'s answer. */
export function visit(pages: Pages, path: string, known: boolean, leave?: Leave): Pages {
  let { open, recent, up, small } = pages;
  if (leave) up = without(up, leave.page);
  if (leave?.how === 'close') {
    open = without(open, leave.page);
    recent = without(recent, leave.page);
    small = without(small, leave.page);
  }
  if (path === HOME) return pages.front === null && !leave ? pages : { front: null, open, recent, up: [], small };
  if (path === pages.front && !leave) return pages;
  if (!known) return { front: path, open, recent, up, small };
  up = [...without(up, path), path];
  return {
    front: path,
    open: open.includes(path) ? open : [...open, path],
    recent: [...without(recent, path), path],
    up: small.includes(path) ? onlySmall(up, small) : up,
    small,
  };
}

// Around a small window the home shows, so the full pages behind it count as put away.
const onlySmall = (up: readonly string[], small: readonly string[]) => up.filter(p => small.includes(p));

/** The state once the front page is made a small window, or full again. The address stays. */
export function reshape(pages: Pages, toSmall: boolean): Pages {
  const { front, open, up } = pages;
  if (front === null || !open.includes(front) || pages.small.includes(front) === toSmall) return pages;
  const small = toSmall ? [...pages.small, front] : without(pages.small, front);
  return { ...pages, small, up: toSmall ? onlySmall(up, small) : up };
}

/** Where minimising or closing the front page leads: the page that was behind it, or the home. */
export const behind = ({ front, up }: Pages) => without(up, front ?? HOME).pop() ?? HOME;
