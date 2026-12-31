import {
  Activity,
  memo,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { Maximize2, Minus, X } from 'lucide-react';
import { PageScreen, PageSlot } from '@/components/loading-screen';
import { forgetPage } from '@/components/page-loading';
import { PageScrollerContext } from '@/lib/page-scroller';
import type { Layer } from './layers';
import { isByKey, movePage, type Shot } from './movement';
import { nameOf } from './names';
import type { Leave } from './pages-state';
import { placeOf } from './scroll-places';
import { useWindowFrame } from './use-window-frame';

export type PageContent = ComponentType<{ path: string }>;

type Actions = {
  onLanded: (id: number) => void;
  /** Told when a window starts and stops to move or change. */
  onMoving: (moving: boolean) => void;
  onGo: (path: string) => void;
  onPutAway: (how: Leave['how']) => void;
  onFull: () => void;
};

type Props = Actions & { layers: Layer[]; front: string | null; Page: PageContent };

const EDGES = ['n', 'e', 's', 'w', 'ne', 'se', 'sw', 'nw'];

/**
 * The open pages, over the home. The one in front is an ordinary part of the document, which the browser scrolls. A page on
 * the move is held to the screen, and the others are hidden but keep everything that was opened or typed in them. Small
 * windows lie over the home, each with its own scrolling.
 */
export default function OpenPages({ layers, front, ...rest }: Props) {
  const small = layers.filter(l => l.small);
  return (
    <div className='shell-pages'>
      {layers.map(layer => (
        <OpenPage
          key={layer.id}
          layer={layer}
          front={layer.path === front && !layer.closing}
          nth={Math.max(0, small.indexOf(layer))}
          {...rest}
        />
      ))}
    </div>
  );
}

type OpenPageProps = Actions & { layer: Layer; front: boolean; nth: number; Page: PageContent };

const OpenPage = memo(function OpenPage({ layer, front, nth, Page, ...actions }: OpenPageProps) {
  const { id, path, at, small, opening } = layer;
  const { onLanded, onMoving, onGo, onPutAway, onFull } = actions;
  useState(() => forgetPage(path)); // what an earlier one at this address reported
  const frame = useWindowFrame({ layer, nth, onMoving, onLanded });
  const { framed, scroller, pageRef: ref, place } = frame;
  const filled = useFilled(opening !== 'dark');
  const moving = at === 'in' || at === 'out';

  const done = useCallback(() => onLanded(id), [id, onLanded]);
  const way = at === 'in' ? 'in' : layer.closing ? 'close' : 'minimise';
  const shot = useRef<Shot | null>(null);
  useLayoutEffect(() => {
    if (!moving) {
      shot.current = null;
      return;
    }
    const stop = movePage(ref.current!, { way, path, place: place(), from: shot.current, onDone: done });
    return () => {
      shot.current = stop();
    };
  }, [ref, moving, way, path, place, done]);

  usePausedVideos(ref, at === 'away');

  const still = at === 'base' || at === 'up';
  const raise = !front && at === 'up' ? () => onGo(path) : undefined;

  return (
    <div
      ref={ref}
      className='shell-page'
      data-at={at}
      data-front={front || undefined}
      data-framed={framed || undefined}
      role={framed ? 'region' : undefined}
      aria-label={framed ? nameOf(path) : undefined}
      inert={!front && at !== 'up'}
      tabIndex={-1}
      style={{ zIndex: layer.z }}
      onPointerDownCapture={raise}
      onFocusCapture={() => isByKey() && raise?.()} // a press raises it already
    >
      {framed && (
        <header className='shell-titlebar' inert={!small}>
          <button
            type='button'
            className='shell-handle'
            aria-label={`${nameOf(path)} window. Arrow keys move it, Shift and arrow keys resize it, Enter fills the screen.`}
            {...frame.drag('')}
            onDoubleClick={onFull}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.repeat) onFull();
              else frame.onArrow(e);
            }}
          >
            {nameOf(path)}
          </button>
          <button
            type='button'
            className='shell-btn'
            aria-label={`Minimise ${nameOf(path)}`}
            onClick={() => onPutAway('minimise')}
          >
            <Minus aria-hidden />
          </button>
          <button type='button' className='shell-btn' aria-label={`Show ${nameOf(path)} full screen`} onClick={onFull}>
            <Maximize2 aria-hidden />
          </button>
          <button
            type='button'
            className='shell-btn'
            aria-label={`Close ${nameOf(path)}`}
            onClick={() => onPutAway('close')}
          >
            <X aria-hidden />
          </button>
        </header>
      )}
      <div className='shell-page-view'>
        <div ref={frame.setScroller} className='shell-page-scroll' tabIndex={framed ? -1 : undefined}>
          <Activity mode={at === 'away' ? 'hidden' : 'visible'}>
            <div
              ref={frame.bodyRef}
              className='shell-page-body'
              style={moving && !framed ? { top: -placeOf(path) } : undefined}
            >
              {filled && (
                <PageScrollerContext value={framed ? scroller : null}>
                  <PageSlot path={path}>
                    <Page path={path} />
                  </PageSlot>
                </PageScrollerContext>
              )}
            </div>
          </Activity>
        </div>
        <PageScreen path={path} opening={opening} front={front} landed={still} away={at === 'away'} />
      </div>
      {small && EDGES.map(side => <div key={side} className='shell-edge' data-side={side} {...frame.drag(side)} />)}
    </div>
  );
});

/** A new page starts to move first, dark, and is filled right after: building it takes a moment. */
function useFilled(atOnce: boolean) {
  const [filled, setFilled] = useState(atOnce);
  useEffect(() => {
    if (filled) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => startTransition(() => setFilled(true)));
    });
    return () => cancelAnimationFrame(frame);
  }, [filled]);
  return filled;
}

/** Videos go on playing in a hidden page unless they are told not to. */
function usePausedVideos(ref: React.RefObject<HTMLElement | null>, away: boolean) {
  useEffect(() => {
    if (!away) return;
    const playing = [...ref.current!.querySelectorAll('video')].filter(video => !video.paused);
    for (const video of playing) video.pause();
    return () => {
      for (const video of playing) if (video.isConnected) video.play().catch(() => {});
    };
  }, [ref, away]);
}
