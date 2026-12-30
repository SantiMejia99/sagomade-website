import { useCallback, useEffect, useState, type RefObject } from 'react';
import { prefersStill } from '@/features/about/hooks';
import { useInView } from '@/components/playground/use-in-view';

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
