import { lazy, Suspense, useCallback, useState, useSyncExternalStore } from 'react';
import { VOID } from '@/components/playground/void-config';
import '@/components/playground/playground.css';
import './galaxy.css';
import BootScreen from '@/components/boot-screen';
import { useBoot } from '@/components/use-boot';
import GalaxyList from './galaxy-list';
import type { StageProps } from './galaxy-stage';

// The 3D code is a separate download, requested only when it is going to be used.
const GalaxyStage = lazy(() => import('./galaxy-stage'));

const { readout } = VOID;

const COLORS = {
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

type HomeProps = Omit<StageProps, 'onFail' | 'lit'>;

/** The home page: an infinite grid of projects floating in a void. Zoom in on one and the rest drift away. */
export default function Home(props: HomeProps) {
  const reducedMotion = useSyncExternalStore(subscribeMotion, () => motionQuery().matches);
  const [failed, setFailed] = useState(() => !hasWebGL());
  const { booting, lit, open, done } = useBoot(props.paused, props.calm);
  const fail = useCallback(() => setFailed(true), []);

  if (reducedMotion || failed)
    return (
      <main className='gx-plain' style={COLORS}>
        <GalaxyList />
      </main>
    );

  return (
    <main className='gx-root' style={COLORS}>
      <Suspense fallback={null}>
        <GalaxyStage {...props} onFail={fail} lit={lit} />
      </Suspense>
      {booting && <BootScreen onOpen={open} onDone={done} />}
    </main>
  );
}
