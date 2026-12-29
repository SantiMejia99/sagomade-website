import { lazy, Suspense, useCallback, useState, useSyncExternalStore } from 'react';
import { VOID } from '@/components/playground/void-config';
import '@/components/playground/playground.css';
import './galaxy.css';
import GalaxyList from './galaxy-list';

// The 3D code is a separate download, requested only when it is going to be used.
const GalaxyStage = lazy(() => import('./galaxy-stage'));

const { crt, readout } = VOID;

// The same glass as the current home: its tunables as the custom properties playground.css expects.
const GLASS = {
  '--pg-crt-radius': `${crt.cornerRadius}px`,
  '--pg-crt-radius-phone': `${crt.cornerRadiusPhone}px`,
  '--pg-scan-period': `${crt.scanlinePeriod}px`,
  '--pg-scan-opacity': crt.scanlineOpacity,
  '--pg-vignette': crt.vignette,
  '--pg-vignette-inset': crt.vignetteInset,
  '--pg-glass-opacity': crt.highlightOpacity,
  '--gx-bright': readout.bright,
  '--gx-dim': readout.dim,
  '--gx-blink': `${readout.cursorBlinkMs}ms`,
} as React.CSSProperties;

const motionQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribeMotion = (fn: () => void) => {
  const query = motionQuery();
  query.addEventListener('change', fn);
  return () => query.removeEventListener('change', fn);
};

let webgl: boolean | undefined;
function hasWebGL() {
  if (webgl === undefined) {
    const context = document.createElement('canvas').getContext('webgl2');
    webgl = context !== null;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return webgl;
}

/** PROTOTYPE at /lab/galaxy: the home page as an infinite grid of projects floating in a void: zoom goes from everything to a category to one project. Not linked from the site. */
export default function GalaxyPage() {
  const reducedMotion = useSyncExternalStore(subscribeMotion, () => motionQuery().matches);
  const [failed, setFailed] = useState(() => !hasWebGL());
  const fail = useCallback(() => setFailed(true), []);

  if (reducedMotion || failed)
    return (
      <main className='gx-plain' style={GLASS}>
        <GalaxyList />
      </main>
    );

  return (
    <main className='gx-root' style={GLASS}>
      <Suspense fallback={null}>
        <GalaxyStage onFail={fail} />
      </Suspense>
    </main>
  );
}
