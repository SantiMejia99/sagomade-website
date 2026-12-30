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
import { PageScreen, PageSlot } from '@/components/loading-screen';
import { forgetPage } from '@/components/page-loading';
import type { Layer } from './layers';
import { movePage, type Shot } from './movement';
import { placeOf } from './scroll-places';

export type PageContent = ComponentType<{ path: string }>;

type Props = { layers: Layer[]; front: string | null; onLanded: (id: number) => void; Page: PageContent };

/**
 * The open pages, over the home. The one in front is an ordinary part of the document, which the browser scrolls. A page on
 * the move is held to the screen, and the others are hidden but keep everything that was opened or typed in them.
 */
export default function OpenPages({ layers, front, onLanded, Page }: Props) {
  return (
    <div className='shell-pages'>
      {layers.map(layer => (
        <OpenPage
          key={layer.id}
          layer={layer}
          front={layer.path === front && !layer.closing}
          onLanded={onLanded}
          Page={Page}
        />
      ))}
    </div>
  );
}

type OpenPageProps = { layer: Layer; front: boolean; onLanded: (id: number) => void; Page: PageContent };

const OpenPage = memo(function OpenPage({ layer, front, onLanded, Page }: OpenPageProps) {
  const { id, path, at, opening } = layer;
  useState(() => forgetPage(path)); // what an earlier one at this address reported
  const ref = useRef<HTMLDivElement>(null);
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
    const stop = movePage(ref.current!, { way, path, from: shot.current, onDone: done });
    return () => {
      shot.current = stop();
    };
  }, [moving, way, path, done]);

  usePausedVideos(ref, at === 'away');

  return (
    <div
      ref={ref}
      className='shell-page'
      data-at={at}
      data-front={front || undefined}
      inert={!front}
      tabIndex={-1}
      style={{ zIndex: layer.z }}
    >
      <Activity mode={at === 'away' ? 'hidden' : 'visible'}>
        <div className='shell-page-body' style={moving ? { top: -placeOf(path) } : undefined}>
          {filled && (
            <PageSlot path={path}>
              <Page path={path} />
            </PageSlot>
          )}
        </div>
      </Activity>
      <PageScreen path={path} opening={opening} front={front} landed={at === 'base'} away={at === 'away'} />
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
