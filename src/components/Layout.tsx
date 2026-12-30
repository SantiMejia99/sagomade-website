import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Shell from '@/features/shell/Shell';
import { usePageTitle } from '@/lib/use-page-title';
import PixelPageTransition, { type PixelPageTransitionHandle } from './PixelPageTransition';
import { transitionRef } from './transitionRef';

export default function Layout() {
  const ref = useRef<PixelPageTransitionHandle>(null);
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
    <PixelPageTransition ref={ref} gridSize={12} animationStepDuration={0.6} pixelColor='#0d0d0d'>
      <Shell>
        <Suspense fallback={<div className='min-h-screen' />}>
          <Outlet />
        </Suspense>
      </Shell>
    </PixelPageTransition>
  );
}
