import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';

export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** An element's inner size, known before the first paint. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current!;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

/** A number that runs to its next value. */
export function useRunning(target: number, ms = 450) {
  const [shown, setShown] = useState(target);
  const at = useRef(target);
  useEffect(() => {
    const from = at.current;
    if (from === target) return;
    const began = performance.now();
    let frame = 0;
    const step = () => {
      const t = prefersStill() ? 1 : Math.min(1, (performance.now() - began) / ms);
      at.current = from + (target - from) * (1 - (1 - t) ** 3);
      setShown(Math.round(at.current));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return shown;
}

/**
 * Something picked by pointing at it. A mouse that leaves lets go of it. A finger always leaves, so what it picked stays
 * until the next touch elsewhere, unless the touch turned into a scroll.
 */
export function usePicked<T>(ref: RefObject<HTMLElement | null>) {
  const [picked, setPicked] = useState<T | null>(null);
  const holding = picked !== null;
  useEffect(() => {
    if (!holding) return;
    const onDown = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setPicked(null);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [holding, ref]);

  const letGo = useCallback(() => setPicked(null), []);
  const onPointerLeave = useCallback((e: PointerEvent) => {
    if (e.pointerType === 'mouse') setPicked(null);
  }, []);
  return [picked, setPicked, { onPointerLeave, onPointerCancel: letGo, onBlur: letGo }] as const;
}

/**
 * Calls back with the `data-n` under the pointer. Looks at the place, not at the event's target: a finger that slides keeps
 * the target it first touched.
 */
export function pointing(onPoint: (n: number) => void) {
  const look = (e: PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-n]');
    if (el && e.currentTarget.contains(el)) onPoint(Number(el.dataset.n));
  };
  return { onPointerDown: look, onPointerMove: look };
}

/** Where an arrow key, Home or End leads from `at`; it can be one step outside the list. */
export function keyTarget(e: KeyboardEvent, at: number, length: number): number | undefined {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: length - 1 }[e.key];
  if (to !== undefined) e.preventDefault();
  return to;
}

/** For a row of links or buttons that is one tab stop: the keys move the focus inside it, around the ends. */
export function moveFocus(e: KeyboardEvent<HTMLElement>) {
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('a, button')];
  const to = keyTarget(e, items.indexOf(document.activeElement as HTMLElement), items.length);
  if (to !== undefined) items[(to + items.length) % items.length].focus();
}
