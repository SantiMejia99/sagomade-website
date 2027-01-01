import { useCallback, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { projectsArray } from '@/components/playground/grid-data';
import { arrange, land, type Layer, type Opening } from './layers';
import { prefersStill } from './movement';
import { behind, HOME, isPage, NO_PAGES, pathOf, reshape, visit, type Leave, type Pages } from './pages-state';
import { forgetPlace } from './scroll-places';
import { onResized } from './use-window-frame';
import { hasRoom } from './window-rects';

const PROJECT_IDS = projectsArray.map(p => p.id);

const isRoomy = () => hasRoom({ w: window.innerWidth, h: window.innerHeight });

type Shown = { location: unknown; roomy: boolean; pages: Pages; layers: Layer[]; leave?: Leave };

const known = (path: string) => isPage(path, PROJECT_IDS);
export const isKnownPage = known;

/** The open pages and how they lie, following the browser's address. */
export function usePages() {
  const location = useLocation();
  const type = useNavigationType();
  const navigate = useNavigate();
  const path = pathOf(location.pathname);
  const roomy = useSyncExternalStore(onResized, isRoomy);

  const [shown, setShown] = useState<Shown>(() => {
    const pages = visit(NO_PAGES, path, known(path));
    const opening: Opening = prefersStill() ? 'quiet' : 'first';
    return {
      location,
      roomy,
      pages,
      layers: arrange([], { before: NO_PAGES, after: pages, instant: true, leaving: false, opening, roomy }),
    };
  });

  let now = shown;
  if (shown.location !== location) {
    const instant = type === 'POP';
    // Only for the click that made this history entry, not for coming back to it.
    const leave = instant ? undefined : (location.state as { leave?: Leave } | null)?.leave;
    const pages = visit(shown.pages, path, known(path), leave);
    if (!instant && !shown.pages.open.includes(path)) forgetPlace(path); // a new page starts at its top
    now = {
      location,
      roomy,
      pages,
      leave,
      layers:
        pages === shown.pages
          ? shown.layers
          : arrange(shown.layers, {
              before: shown.pages,
              after: pages,
              instant,
              leaving: leave !== undefined || pages.front === null,
              opening: instant || prefersStill() ? 'quiet' : 'dark',
              roomy,
            }),
    };
    setShown(now);
  } else if (shown.roomy !== roomy) {
    const { pages } = shown;
    const same = { before: pages, after: pages, instant: true, leaving: false, opening: 'quiet' as const };
    now = { ...shown, roomy, layers: arrange(shown.layers, { ...same, roomy }) };
    setShown(now);
  }

  const landed = useCallback((id: number) => setShown(s => ({ ...s, layers: land(s.layers, id) })), []);

  /** Makes the front page a small window, or full again. The address stays. */
  const setSmall = useCallback((small: boolean) => {
    setShown(s => {
      const pages = reshape(s.pages, small);
      if (pages === s.pages || !s.roomy) return s;
      const how = { before: s.pages, after: pages, instant: false, leaving: false, roomy: true } as const;
      return { ...s, pages, leave: undefined, layers: arrange(s.layers, { ...how, opening: 'quiet' }) };
    });
  }, []);

  const { pages } = now;
  const putAway = useCallback(
    (how: Leave['how'], page = pages.front) => {
      if (page === null) return;
      const state = { leave: { page, how } };
      if (page === pages.front) navigate(behind(pages), { state });
      else navigate(pages.front ?? HOME, { state, replace: true }); // a window further back: the address stays
    },
    [navigate, pages]
  );
  const go = useCallback(
    (to: string) => {
      if (to !== (pages.front ?? HOME)) navigate(to);
    },
    [navigate, pages]
  );

  return { pages, layers: now.layers, leave: now.leave, roomy, landed, putAway, go, setSmall };
}
