import { useCallback, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { projectsArray } from '@/components/playground/grid-data';
import { arrange, land, type Layer, type Opening } from './layers';
import { prefersStill } from './movement';
import { behind, HOME, isPage, NO_PAGES, pathOf, visit, type Leave, type Pages } from './pages-state';
import { forgetPlace } from './scroll-places';

const PROJECT_IDS = projectsArray.map(p => p.id);

type Shown = { location: unknown; pages: Pages; layers: Layer[]; leave?: Leave };

const known = (path: string) => isPage(path, PROJECT_IDS);
export const isKnownPage = known;

/** The open pages and how they lie, following the browser's address. */
export function usePages() {
  const location = useLocation();
  const type = useNavigationType();
  const navigate = useNavigate();
  const path = pathOf(location.pathname);

  const [shown, setShown] = useState<Shown>(() => {
    const pages = visit(NO_PAGES, path, known(path));
    const opening: Opening = prefersStill() ? 'quiet' : 'first';
    return {
      location,
      pages,
      layers: arrange([], { before: NO_PAGES, after: pages, instant: true, leaving: false, opening }),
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
            }),
    };
    setShown(now);
  }

  const landed = useCallback((id: number) => setShown(s => ({ ...s, layers: land(s.layers, id) })), []);

  const { pages } = now;
  const putAway = useCallback(
    (how: Leave['how']) => {
      if (pages.front !== null) navigate(behind(pages), { state: { leave: { page: pages.front, how } } });
    },
    [navigate, pages]
  );
  const go = useCallback(
    (to: string) => {
      if (to !== (pages.front ?? HOME)) navigate(to);
    },
    [navigate, pages]
  );

  return { pages, layers: now.layers, leave: now.leave, landed, putAway, go };
}
