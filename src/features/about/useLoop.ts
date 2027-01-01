import { useEffect, useRef, type RefObject } from 'react';
import { useInView } from '@/components/playground/use-in-view';
import { prefersStill } from './hooks';

const PER_SECOND = 60;

/**
 * Calls `step` while the element is near the screen: for every frame while somebody is at it, otherwise 60 times a second,
 * also on a faster screen. It stops when `step` returns false, until `wake`.
 */
export function useLoop(ref: RefObject<HTMLElement | null>, step: (seconds: number, still: boolean) => boolean | void) {
  const near = useInView(ref, '80px');
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  const wake = useRef(() => {});
  useEffect(() => {
    if (!near) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = 0;
      if (last && now - last < 1000 / PER_SECOND - 3 && !ref.current?.matches(':hover, :focus-within')) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const seconds = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (latest.current(seconds, prefersStill()) === false) last = 0;
      else frame = requestAnimationFrame(tick);
    };
    wake.current = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    wake.current();
    return () => {
      cancelAnimationFrame(frame);
      wake.current = () => {};
    };
  }, [near, ref]);
  return wake;
}

/** Sizes a canvas to its box in device pixels and hands back a cleared context that draws in CSS pixels. */
export function clean(canvas: HTMLCanvasElement, w: number, h: number) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}
