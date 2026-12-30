import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { IDLE } from './layout';

const distance = (el: Element | null, x: number, y: number) => {
  if (!el) return Infinity;
  const r = el.getBoundingClientRect();
  return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
};

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || t.matches('input, textarea, select'));

const QUIET_KEYS = new Set([
  ...['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'],
  // For reading: they scroll the page.
  ...['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'PageUp', 'PageDown', 'Home', 'End'],
]);

/**
 * Whether the logo and dock are large (awake) or resting small in the corners. They wake when the pointer comes near,
 * a key is pressed or keyboard focus enters them, and settle again shortly after the last of those ends. While `held`
 * they stay awake, and the first countdown starts when that ends.
 */
export function useAwake(
  logoRef: RefObject<HTMLElement | null>,
  dockRef: RefObject<HTMLElement | null>,
  held: boolean,
  onNear: () => void
) {
  const [awake, setAwake] = useState(true);
  const awakeRef = useRef(true);
  const near = useRef(false);
  const focused = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const set = useCallback((next: boolean) => {
    awakeRef.current = next;
    setAwake(next);
  }, []);

  const settle = useCallback(
    (ms: number) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (!near.current && !focused.current) set(false);
      }, ms);
    },
    [set]
  );

  const wake = useCallback(
    (ms: number = IDLE.key) => {
      set(true);
      settle(ms);
    },
    [set, settle]
  );

  useEffect(() => {
    if (held) return;
    wake(IDLE.first);
    return () => clearTimeout(timer.current);
  }, [held, wake]);

  useEffect(() => {
    if (held) return;
    let frame = 0;

    const check = (x: number, y: number) => {
      const reach = awakeRef.current ? IDLE.nearAwake : IDLE.nearIdle;
      const next = Math.min(distance(logoRef.current, x, y), distance(dockRef.current, x, y)) < reach;
      if (next === near.current) return;
      near.current = next;
      if (next) {
        set(true);
        onNear();
      } else settle(IDLE.leave);
    };

    // Checked once per frame, always with the newest position: a quick move that stops near the bar must still wake it.
    let last: PointerEvent | null = null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      last = e;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (last) check(last.clientX, last.clientY);
      });
    };
    const onLeave = () => {
      if (!near.current) return;
      near.current = false;
      settle(IDLE.leave);
    };
    const onKey = (e: KeyboardEvent) => {
      if (QUIET_KEYS.has(e.key) || e.metaKey || e.ctrlKey || isTyping(e.target)) return;
      wake();
    };
    const inBar = (t: EventTarget | null) =>
      t instanceof Node && !!(logoRef.current?.contains(t) || dockRef.current?.contains(t));
    const onFocusIn = (e: FocusEvent) => {
      const next = inBar(e.target) && (e.target as Element).matches(':focus-visible');
      if (next) set(true);
      else if (focused.current) settle(IDLE.leave);
      focused.current = next;
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!focused.current || inBar(e.relatedTarget)) return;
      focused.current = false;
      settle(IDLE.leave);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, [logoRef, dockRef, held, onNear, set, settle, wake]);

  return { awake, wake };
}
