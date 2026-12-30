import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { colorMap } from '@/components/playground/grid-data';
import { transitionRef } from '@/components/transitionRef';
import { useIntroShowing } from '@/lib/intro';
import type { SearchProps } from './SearchPanel';
import SystemBar from './SystemBar';
import { useAwake } from './use-awake';
import './logo.css';
import './shell.css';

// Search brings every project's data along, so it loads when it is about to be used.
const loadSearch = () => import('./SearchPanel');
const preloadSearch = () => void loadSearch().catch(() => {});

/** The logo, the dock and search, around the page on screen. */
export default function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const intro = useIntroShowing();
  const logoRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLElement>(null);
  const { awake, wake } = useAwake(logoRef, dockRef, intro, preloadSearch);

  const [searching, setSearching] = useState(false);
  const [Panel, setPanel] = useState<ComponentType<SearchProps> | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const go = useCallback(
    (path: string) => {
      // Already there: no transition. The home answers by zooming back out to all projects.
      if (path === pathname) return navigate(path, { replace: true });
      const swap = () => navigate(path);
      if (transitionRef.current)
        transitionRef.current.navigate(swap, colorMap[Number(path.split('/projects/')[1])] ?? '#0d0d0d');
      else swap();
    },
    [navigate, pathname]
  );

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
    opener.current?.focus({ preventScroll: true });
    opener.current = null;
  }, [searching]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      e.preventDefault();
      if (searching) dismissSearch();
      else if (!intro && !transitionRef.current?.isShowing() && !document.querySelector('[role="dialog"]'))
        openSearch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searching, intro, openSearch, dismissSearch]);

  // The page behind keeps still while search is open. A phone's keyboard moves it all the same, so put it back after.
  // A layout effect, so that this comes before a page opened from search scrolls to its top.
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

  return (
    <>
      <div inert={searching}>
        <SystemBar logoRef={logoRef} dockRef={dockRef} path={pathname} awake={awake} onGo={go} onSearch={openSearch} />
        {children}
      </div>
      {searching && Panel && (
        <Panel
          path={pathname}
          onChoose={path => {
            opener.current = null;
            dismissSearch();
            go(path);
          }}
          onDismiss={dismissSearch}
        />
      )}
    </>
  );
}
