import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageScreen, PageSlot } from '@/components/loading-screen';
import { isLoadingShown } from '@/components/page-loading';
import Home from '@/features/galaxy/galaxy-page'; // its 3D code loads later
import { whenIdle } from '@/lib/when-idle';
import { useIntroShowing } from '@/lib/intro';
import '@/lib/leaving';
import { usePageTitle } from '@/lib/use-page-title';
import { PHONE_MAX } from './layout';
import { dockButton, isByKey, moveFocus, watchPresses } from './movement';
import OpenPages, { type PageContent } from './OpenPages';
import { HOME } from './pages-state';
import { useScrollPlaces } from './scroll-places';
import type { SearchProps } from './SearchPanel';
import SystemBar from './SystemBar';
import { useAwake } from './use-awake';
import { isKnownPage, usePages } from './use-pages';
import './logo.css';
import './shell.css';

// Search brings every project's data along, so it loads when it is about to be used.
const loadSearch = () => import('./SearchPanel');
const preloadSearch = () => void loadSearch().catch(() => {});

const POPUP = '[role="dialog"]';
const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || t.matches('input, textarea, select'));

/** What takes the focus for a page, so that the keys that scroll do so there. */
const focusOf = (page: Element | null) =>
  (page?.hasAttribute('data-framed')
    ? page.querySelector<HTMLElement>('.shell-page-scroll')
    : page) as HTMLElement | null;

/** The whole site: the home, the open pages over it, and above them the logo, the dock and search. */
export default function Shell({ Page }: { Page: PageContent }) {
  const { pages, layers, leave, roomy, landed, putAway, go, setSmall } = usePages();
  const { front } = pages;
  const path = front ?? HOME;
  const navigate = useNavigate();
  usePageTitle();

  const base = layers.find(l => l.at === 'base')?.path ?? null;
  /** The front page is a small window, so the home around it can be used. */
  const windowed = layers.some(l => l.path === front && !l.closing && l.small);
  const homeFree = front === null || windowed;
  useScrollPlaces(base ?? HOME);
  useEffect(watchPresses, []);

  // The home starts when it is first seen, and then stays.
  const [homeStarted, setHomeStarted] = useState(base === null);
  if (front === null && base === null && !homeStarted) setHomeStarted(true);
  // Where pages can be made small it gets ready behind the first page, once that has settled, so that it is there at once. If
  // the page is made small before: after it has moved, because starting takes all the browser has.
  useEffect(() => {
    if (homeStarted || !roomy) return;
    let cancel = () => {};
    const timer = setTimeout(
      () => {
        cancel = whenIdle(() => setHomeStarted(true));
      },
      windowed ? 500 : 1200
    );
    return () => {
      clearTimeout(timer);
      cancel();
    };
  }, [homeStarted, windowed, roomy]);
  const [homePresses, setHomePresses] = useState(0);
  const openProject = useCallback((id: number) => navigate(`/projects/${id}`), [navigate]);

  const intro = useIntroShowing();
  const logoRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLElement>(null);
  const { awake, wake } = useAwake(logoRef, dockRef, intro, preloadSearch);

  const [searching, setSearching] = useState(false);
  const [Panel, setPanel] = useState<ComponentType<SearchProps> | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const onLogo = useCallback(() => {
    // Already there: the home answers by zooming back out to all projects.
    if (front === null) setHomePresses(n => n + 1);
    else go(HOME);
  }, [front, go]);

  const shrink = useCallback(() => setSmall(true), [setSmall]);
  const fill = useCallback(() => setSmall(false), [setSmall]);

  const openSearch = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    setSearching(true);
    loadSearch().then(
      m => setPanel(() => m.default),
      () => setSearching(false)
    );
  }, []);
  const dismissSearch = useCallback(() => {
    setSearching(false);
    wake();
  }, [wake]);

  // Give focus back once the page behind can take it again.
  useEffect(() => {
    if (searching) return;
    moveFocus(opener.current);
    opener.current = null;
  }, [searching]);

  // Focus follows the pages: to the one that opens, and to the picture in the dock of the one that is put away.
  const focused = useRef(front);
  useEffect(() => {
    const before = focused.current;
    if (before === front) {
      // A window further back was put away, and the focus with it.
      if (leave && front !== null && leave.page !== front)
        moveFocus(focusOf(document.querySelector('.shell-page[data-front]')));
      return;
    }
    focused.current = front;
    const at = document.activeElement;
    let target: HTMLElement | null = null;
    if (leave || front === null) {
      if (!leave && at?.closest('.shell-root')) return; // the logo
      target =
        (window.innerWidth > PHONE_MAX && before && leave?.how !== 'close' ? dockButton(before) : null) ??
        dockRef.current!.querySelector<HTMLElement>('[data-search]');
    } else {
      const page = document.querySelector('.shell-page[data-front]');
      if (page?.contains(at)) return; // a window pressed or tabbed into
      target = focusOf(page);
    }
    moveFocus(target);
  }, [front, leave]);

  // The button that changed the shape is gone. The keyboard goes on at the title bar, where the keys for a window are.
  const wasWindowed = useRef({ front, windowed });
  useEffect(() => {
    const before = wasWindowed.current;
    wasWindowed.current = { front, windowed };
    if (before.front !== front || before.windowed === windowed) return;
    const page = document.querySelector('.shell-page[data-front]');
    const handle = windowed && isByKey() ? page?.querySelector<HTMLElement>('.shell-handle') : null;
    moveFocus(handle ?? focusOf(page));
  }, [front, windowed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Search, a pop-up and the project list close themselves, and only themselves.
        if (e.defaultPrevented || e.isComposing || searching || intro || front === null) return;
        if (isTyping(e.target) || document.querySelector(POPUP)) return;
        putAway(isKnownPage(front) ? 'minimise' : 'close');
        return;
      }
      if (e.key.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      e.preventDefault();
      if (searching) dismissSearch();
      else if (!intro && !isLoadingShown() && !document.querySelector(POPUP)) openSearch();
    };
    // Always the last to hear of a key, however late a page started listening: what is inside the page comes first.
    const beLast = () => {
      window.removeEventListener('keydown', onKey);
      window.addEventListener('keydown', onKey);
    };
    window.addEventListener('keydown', beLast, true);
    return () => {
      window.removeEventListener('keydown', beLast, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [searching, intro, front, putAway, openSearch, dismissSearch]);

  // The page behind keeps still while search is open. A phone's keyboard moves it all the same, so put it back after.
  // A layout effect, so that this comes before a page opened from search scrolls to its place.
  useLayoutEffect(() => {
    if (!searching) return;
    const { style } = document.documentElement;
    const before = style.overflow;
    const top = window.scrollY;
    style.overflow = 'hidden';
    return () => {
      style.overflow = before;
      window.scrollTo({ top, behavior: 'instant' });
    };
  }, [searching]);

  /** For search: the open pages that are not in front, the last one used first. */
  const others = useMemo(() => pages.recent.filter(p => p !== front).reverse(), [pages, front]);

  return (
    <>
      <div inert={searching}>
        <SystemBar
          logoRef={logoRef}
          dockRef={dockRef}
          front={front}
          open={pages.open}
          awake={awake}
          onLogo={onLogo}
          onGo={go}
          onPutAway={putAway}
          onShrink={windowed || !roomy ? undefined : shrink}
          windowed={windowed}
          onSearch={openSearch}
        />
        {homeStarted && (
          <div
            className='shell-home'
            data-covered={base !== null || undefined}
            inert={!homeFree}
            onFocusCapture={e => {
              // From the dock the Tab key goes to the window in front. The home is one step back from there.
              const from = e.relatedTarget as Element | null;
              if (windowed && isByKey() && from?.closest('.shell-root'))
                moveFocus(document.querySelector('.shell-page[data-front] .shell-handle'));
            }}
          >
            <PageSlot path={HOME}>
              <Home
                onOpen={openProject}
                paused={base !== null}
                front={homeFree}
                calm={windowed}
                presses={homePresses}
              />
            </PageSlot>
            <PageScreen path={HOME} front={front === null} landed away={base !== null} />
          </div>
        )}
        <OpenPages
          layers={layers}
          front={front}
          onLanded={landed}
          onGo={go}
          onPutAway={putAway}
          onFull={fill}
          Page={Page}
        />
      </div>
      {searching && Panel && (
        <Panel
          path={path}
          open={others}
          onChoose={to => {
            opener.current = null;
            dismissSearch();
            if (to === HOME) onLogo();
            else go(to);
          }}
          onDismiss={dismissSearch}
        />
      )}
    </>
  );
}
