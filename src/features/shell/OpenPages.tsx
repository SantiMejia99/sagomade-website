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
import { isByKey, moveFocus, movePage, type Shot } from './movement';
import { nameOf } from './names';
import type { Leave } from './pages-state';
import { placeOf } from './scroll-places';
import { useWindowFrame } from './use-window-frame';

export type PageContent = ComponentType<{ path: string }>;

type Actions = {
  onLanded: (id: number) => void;
  onGo: (path: string) => void;
  onPutAway: (how: Leave['how'], path: string) => void;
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
  return (
    <div className='shell-pages'>
      {layers.map(layer => (
        <OpenPage key={layer.id} layer={layer} front={layer.path === front && !layer.closing} {...rest} />
      ))}
    </div>
  );
}

type OpenPageProps = Actions & { layer: Layer; front: boolean; Page: PageContent };

const OpenPage = memo(function OpenPage({ layer, front, Page, ...actions }: OpenPageProps) {
  const { id, path, at, small, opening } = layer;
  const { onLanded, onGo, onPutAway, onFull } = actions;
  useState(() => forgetPage(path)); // what an earlier one at this address reported
  const frame = useWindowFrame({ layer, onLanded });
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
  const asked = useRef(-Infinity);
  const raise = () => {
    if (front || at !== 'up' || performance.now() - asked.current < 300) return; // a press also brings focus
    asked.current = performance.now();
    onGo(path);
  };
  // Only the page in front can be full, so a window further back gets there first.
  const wantsFull = useRef(false);
  const fill = () => {
    if (front) return onFull();
    wantsFull.current = true;
    raise();
  };
  useEffect(() => {
    if (front && wantsFull.current) onFull();
    wantsFull.current = false;
  }, [front, onFull]);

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
      onPointerDownCapture={e => {
        if (!(e.target as Element).closest('[data-puts-away]')) raise();
      }}
      onFocusCapture={e => {
        if (front || at !== 'up' || !isByKey()) return;
        // The Tab key goes from one window to the next, but from the dock or the home to the one in front.
        if ((e.relatedTarget as Element | null)?.closest('.shell-page')) raise();
        else moveFocus(document.querySelector('.shell-page[data-front] .shell-handle'));
      }}
    >
      {framed && (
        <header className='shell-titlebar' inert={!small}>
          <button
            type='button'
            className='shell-handle'
            aria-label={`${nameOf(path)} window. Arrow keys move it, Shift and arrow keys resize it, Enter fills the screen.`}
            {...frame.drag('')}
            onDoubleClick={fill}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.repeat) fill();
              else frame.onArrow(e);
            }}
          >
            {nameOf(path)}
          </button>
          <button
            type='button'
            className='shell-btn'
            data-puts-away
            aria-label={`Minimise ${nameOf(path)}`}
            onClick={() => onPutAway('minimise', path)}
          >
            <Minus aria-hidden />
          </button>
          <button type='button' className='shell-btn' aria-label={`Show ${nameOf(path)} full screen`} onClick={fill}>
            <Maximize2 aria-hidden />
          </button>
          <button
            type='button'
            className='shell-btn'
            data-puts-away
            aria-label={`Close ${nameOf(path)}`}
            onClick={() => onPutAway('close', path)}
          >
            <X aria-hidden />
          </button>
        </header>
      )}
      <div className='shell-page-view' data-small={small || undefined}>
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
