import type { Pages } from './pages-state';

// How the open pages lie on top of each other while one of them moves. Like pages-state.ts, without imports that run.

/** How a page's loading screen comes up, see loading-screen.tsx. */
export type Opening = 'dark' | 'first' | 'quiet';

export type Layer = {
  /** A page that is closed and opened again is a new one. */
  id: number;
  path: string;
  z: number;
  /**
   * base: the page the browser scrolls. up: a small window in its place, over the home. in, out: on the move above them.
   * grow: a small window becoming full. away: kept, not shown. There is no base while the home is what lies underneath.
   */
  at: 'base' | 'up' | 'in' | 'out' | 'grow' | 'away';
  small: boolean;
  /** It got there at once, without movement. */
  instant: boolean;
  /** Closed: gone as soon as it is out of sight. */
  closing: boolean;
  opening: Opening;
};

type Change = {
  before: Pages;
  after: Pages;
  /** Without movement: the first page, back and forward, a screen that got too small for windows. */
  instant: boolean;
  /** The front page was put away, so what is behind it shows. Otherwise a page comes in on top. */
  leaving: boolean;
  opening: Opening;
  /** Whether the screen has room for small windows. Without it every page is full. */
  roomy: boolean;
};

const settle = (layers: Layer[]) => layers.filter(l => !(l.closing && l.at === 'away'));
const highest = (layers: Layer[]) => Math.max(0, ...layers.map(l => l.z));

/** The layers after the open pages have changed. */
export function arrange(layers: readonly Layer[], change: Change): Layer[] {
  const { before, after, instant, leaving, opening, roomy } = change;
  const next = layers.map(l => {
    const closing = l.closing || !(after.open.includes(l.path) || l.path === after.front);
    return { ...l, closing, instant, small: closing ? l.small : roomy && after.small.includes(l.path) };
  });
  let target = next.find(l => l.path === after.front && !l.closing);
  if (!target && after.front !== null) {
    const id = Math.max(0, ...next.map(l => l.id)) + 1;
    target = { id, path: after.front, z: 0, at: 'away', small: false, instant, closing: false, opening };
    next.push(target);
  }
  const wasSmall = layers.find(l => l.id === target?.id)?.small ?? false;
  /** A full page on its way in: until it is there, everything below it stays. */
  const covering = !!target && !target.small && !instant && !leaving && target.at !== 'base';

  const old = next.find(l => l.path === before.front && l !== target);
  if (old && !covering) old.z = highest(next) + 1;
  if (target && !leaving) target.z = highest(next) + 1;

  for (const l of next) {
    const shown = l.at !== 'away' && l.at !== 'out';
    if (l === target) {
      if (covering) l.at = shown && (wasSmall || l.at === 'grow') ? 'grow' : 'in';
      else if (!l.small) l.at = 'base';
      else if (shown) l.at = l.at === 'in' && wasSmall ? 'in' : 'up';
      else l.at = instant || leaving ? 'up' : 'in';
    } else if (target?.small && l.small && !l.closing && after.up.includes(l.path)) {
      if (l.at !== 'in' || instant) l.at = 'up';
    } else if (!covering && shown) {
      l.at = !instant && (l === old || l.small) ? 'out' : 'away';
    } else if (instant) l.at = 'away';
  }
  return settle(next);
}

/** The layers after one has finished moving. */
export function land(layers: readonly Layer[], id: number): Layer[] {
  const landed = layers.find(l => l.id === id);
  if (!landed || !['in', 'out', 'grow'].includes(landed.at)) return [...layers];
  if (landed.at === 'in' && landed.small) return layers.map(l => (l === landed ? { ...l, at: 'up' } : l));
  const covers = landed.at !== 'out';
  return settle(
    layers.map(l => {
      if (l === landed) return { ...l, at: covers ? 'base' : 'away' };
      return covers && l.z < landed.z ? { ...l, at: 'away' } : l;
    })
  );
}
