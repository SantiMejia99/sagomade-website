import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { prefersStill } from '@/features/about/hooks';
import { useInView } from '@/components/playground/use-in-view';
import { usePageScroller } from '@/lib/page-scroller';

const READING_LINE = '0px 0px -20% 0px';

/** True from the moment an element is well on screen, and from then on. One hook per element: useInView has one listener for it. */
export function useSeen(ref: RefObject<Element | null>) {
  const inView = useInView(ref, READING_LINE);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (inView) setSeen(true);
  }, [inView]);
  return seen;
}

/**
 * How often each of `count` parts of a figure has played its animation. All of them play once when the figure comes on
 * screen; after that one of them does every `every` ms while the figure is in sight, and whenever `play` is called.
 */
export function usePlays(ref: RefObject<Element | null>, count: number, every: number) {
  const inView = useInView(ref, READING_LINE);
  const [plays, setPlays] = useState<number[]>(() => Array(count).fill(0));
  const play = useCallback((i: number) => setPlays(all => all.map((n, at) => (at === i ? n + 1 : n))), []);
  useEffect(() => {
    if (!inView) return;
    setPlays(all => all.map(n => n || 1));
    if (prefersStill()) return;
    const timer = setInterval(() => play(Math.floor(Math.random() * count)), every);
    return () => clearInterval(timer);
  }, [inView, play, count, every]);
  return [plays, play] as const;
}

/** A place in the page as the reader scrolls: the element's box, and how high the part of the screen is that shows the page. */
type Place = { top: number; height: number; screen: number };

/** Calls back with where an element is, once per frame at most, whenever the page scrolls or changes size near it. */
export function useScrolled(ref: RefObject<HTMLElement | null>, onMove: (place: Place) => void) {
  const scroller = usePageScroller();
  const near = useInView(ref, '20% 0px');
  const move = useRef(onMove);
  useEffect(() => {
    move.current = onMove;
  });
  useEffect(() => {
    if (!near) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      move.current({
        top: top - (scroller?.getBoundingClientRect().top ?? 0),
        height,
        screen: scroller?.clientHeight ?? window.innerHeight,
      });
    };
    const ask = () => {
      frame ||= requestAnimationFrame(read);
    };
    const target = scroller ?? window;
    target.addEventListener('scroll', ask, { passive: true });
    const observer = new ResizeObserver(ask);
    observer.observe(ref.current!);
    read();
    return () => {
      target.removeEventListener('scroll', ask);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [near, ref, scroller]);
}

export const within = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
