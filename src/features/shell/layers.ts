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
   * base: the page the browser scrolls. in, out: on the move above it. away: kept, not shown.
   * There is no base while the home is what lies underneath.
   */
  at: 'base' | 'in' | 'out' | 'away';
  /** Closed: gone as soon as it is out of sight. */
  closing: boolean;
  opening: Opening;
};

type Change = {
  before: Pages;
  after: Pages;
  /** Without movement: the first page, back and forward. */
  instant: boolean;
  /** The front page was put away, so what is behind it shows. Otherwise a page comes in on top. */
  leaving: boolean;
  opening: Opening;
};

const settle = (layers: Layer[]) => layers.filter(l => !(l.closing && l.at === 'away'));

/** The layers after the open pages have changed. */
export function arrange(layers: readonly Layer[], { before, after, instant, leaving, opening }: Change): Layer[] {
  const next = layers.map(l => ({
    ...l,
    closing: l.closing || !(after.open.includes(l.path) || l.path === after.front),
  }));
  const top = Math.max(0, ...next.map(l => l.z)) + 1;
  let target = next.find(l => l.path === after.front && !l.closing);
  if (!target && after.front !== null) {
    const id = Math.max(0, ...next.map(l => l.id)) + 1;
    target = { id, path: after.front, z: top, at: 'away', closing: false, opening };
    next.push(target);
  }

  if (target && !instant && !leaving && target.at !== 'base') {
    target.at = 'in';
    target.z = top;
    return settle(next);
  }
  // What is underneath shows at once, and the page that was in front moves out above it.
  for (const l of next) {
    if (l === target) l.at = 'base';
    else if (l.at === 'out' && !instant) continue;
    else l.at = !instant && l.path === before.front && l.at !== 'away' ? 'out' : 'away';
  }
  return settle(next);
}

/** The layers after one has finished moving. */
export function land(layers: readonly Layer[], id: number): Layer[] {
  const landed = layers.find(l => l.id === id);
  if (!landed || (landed.at !== 'in' && landed.at !== 'out')) return [...layers];
  const covers = landed.at === 'in';
  return settle(
    layers.map(l => {
      if (l === landed) return { ...l, at: covers ? 'base' : 'away' };
      return covers && l.z < landed.z ? { ...l, at: 'away' } : l;
    })
  );
}
