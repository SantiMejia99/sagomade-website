import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Shell from '@/features/shell/Shell';
import { usePageTitle } from '@/lib/use-page-title';
import LoadingScreen, { PageSlot, type LoadingScreenHandle } from './loading-screen';
import { transitionRef } from './transitionRef';

export default function Layout() {
  const ref = useRef<LoadingScreenHandle>(null);
  usePageTitle();

  useEffect(() => {
    transitionRef.current = ref.current;
    return () => {
      transitionRef.current = null;
    };
  }, []);

  // A page that is opened starts at its top. Back and forward keep the browser's own place.
  const { pathname } = useLocation();
  const opened = useNavigationType() !== 'POP';
  useLayoutEffect(() => {
    if (opened) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, opened]);

  return (
    <>
      <Shell>
        <PageSlot key={pathname} path={pathname}>
          <Outlet />
        </PageSlot>
      </Shell>
      <LoadingScreen ref={ref} />
    </>
  );
}
