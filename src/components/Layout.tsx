import { Suspense, useRef, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import PixelPageTransition, { type PixelPageTransitionHandle } from './PixelPageTransition';
import { transitionRef } from './transitionRef';
import SagoNavigation from './NavigationMenu';
import { usePageTitle } from '@/lib/use-page-title';

export default function Layout() {
  const ref = useRef<PixelPageTransitionHandle>(null);
  usePageTitle();

  useEffect(() => {
    transitionRef.current = ref.current;
    return () => {
      transitionRef.current = null;
    };
  }, []);

  return (
    <PixelPageTransition ref={ref} gridSize={12} animationStepDuration={0.6} pixelColor='#0d0d0d'>
      <SagoNavigation />
      <Suspense fallback={<div className='min-h-screen' />}>
        <Outlet />
      </Suspense>
    </PixelPageTransition>
  );
}
