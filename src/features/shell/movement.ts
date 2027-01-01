import { PHONE_MAX } from './layout';
import type { Rect } from './window-rects';

// How a page comes in and goes out: out of what was pressed and into its picture in the dock, or on a phone up from the
// bottom and down again. Run by the browser itself (transform and opacity only), so a busy page does not make it stutter.

export const MOVE = {
  in: { ms: 350, ease: 'cubic-bezier(0.22, 0.8, 0.2, 1)' },
  minimise: { ms: 400, ease: 'cubic-bezier(0.32, 0.72, 0, 1)' },
  close: { ms: 180, ease: 'cubic-bezier(0.3, 0, 0.7, 1)' },
  phoneIn: { ms: 380, ease: 'cubic-bezier(0.22, 0.8, 0.2, 1)' },
  phoneOut: { ms: 260, ease: 'cubic-bezier(0.4, 0, 0.8, 1)' },
  fadeMs: 120, // instead of all of these with reduced motion
  smallest: 0.03, // of the page's size
  largest: 0.5,
  closeTo: 0.97,
};

type Spot = { x: number; y: number; w: number }; // its centre, and how wide

const spotOf = (el: Element): Spot => {
  const r = el.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width };
};

/** The button in the dock that stands for a page. */
export const dockButton = (path: string) =>
  document.querySelector<HTMLElement>(`.shell-dock [data-page="${CSS.escape(path)}"]`);

export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let press: { at: number; spot: Spot } | null = null;
let byKey = false;
/** Whether the last thing used was the keyboard. */
export const isByKey = () => byKey;

/** Moves focus, and shows where it went only to someone using the keyboard. Safari would show it after a tap or swipe too. */
export function moveFocus(el: HTMLElement | null) {
  const options: FocusOptions & { focusVisible?: boolean } = { preventScroll: true };
  if (!byKey) options.focusVisible = false;
  el?.focus(options);
}

/** Remembers what was pressed last, for a page to grow out of. */
export function watchPresses() {
  const note = (spot: Spot) => (press = { at: performance.now(), spot });
  const onPointer = (e: PointerEvent) => {
    byKey = false;
    const el = (e.target as Element).closest?.('a, button, [role="option"]');
    // A wide row in a list: its picture. Anywhere else, like the home's drawing: the size of a project there.
    if (el) note(spotOf(el.querySelector('img') ?? el));
    else note({ x: e.clientX, y: e.clientY, w: 160 });
  };
  const onKey = (e: KeyboardEvent) => {
    byKey = true;
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = document.querySelector('.shell-option[aria-selected="true"]') ?? document.activeElement;
    if (el && el !== document.body) note(spotOf(el.querySelector('img') ?? el));
  };
  window.addEventListener('pointerdown', onPointer, true);
  window.addEventListener('pointerup', onPointer, true);
  window.addEventListener('keydown', onKey, true);
  return () => {
    window.removeEventListener('pointerdown', onPointer, true);
    window.removeEventListener('pointerup', onPointer, true);
    window.removeEventListener('keydown', onKey, true);
  };
}

const shrunkTo = ({ x, y, w }: Spot, page: Rect) => {
  const scale = Math.min(MOVE.largest, Math.max(MOVE.smallest, w / page.w));
  return `translate(${x - (page.w * scale) / 2}px, ${y - (page.h * scale) / 2}px) scale(${scale})`;
};

const closed = (page: Rect) => {
  const rest = (1 - MOVE.closeTo) / 2;
  return `translate(${page.x + page.w * rest}px, ${page.y + page.h * rest}px) scale(${MOVE.closeTo})`;
};

/** Where an interrupted movement was. */
export type Shot = { transform: string; opacity: string };

type Move = {
  way: 'in' | 'minimise' | 'close';
  path: string;
  /** Where it lies if it is a window, or null for a full page. */
  place: Rect | null;
  from: Shot | null;
  onDone: () => void;
};

/** Moves a page in or out, from where it is if it was moving already. Returns what stops it and tells where it got to. */
export function movePage(el: HTMLElement, { way, path, place, from, onDone }: Move): () => Shot {
  const running: Animation[] = [];
  const run = (frames: Keyframe[], ms: number, easing = 'linear') => {
    const animation = el.animate(frames, { duration: ms, easing, fill: 'both' });
    running.push(animation);
    return animation;
  };
  const still = prefersStill();
  const phone = window.innerWidth <= PHONE_MAX;
  const coming = way === 'in';
  const there = place ? `translate(${place.x}px, ${place.y}px) scale(1)` : 'none';
  const page = place ?? { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
  let main: Animation;

  if (still) {
    main = run([{ opacity: from?.opacity ?? (coming ? 0 : 1) }, { opacity: coming ? 1 : 0 }], MOVE.fadeMs);
  } else if (phone) {
    const below = 'translateY(100%)';
    const { ms, ease } = coming ? MOVE.phoneIn : MOVE.phoneOut;
    main = run(
      [{ transform: from?.transform ?? (coming ? below : 'none') }, { transform: coming ? 'none' : below }],
      ms,
      ease
    );
  } else {
    const button = dockButton(path);
    const pressed = press && performance.now() - press.at < 1500 ? press.spot : null;
    const { ms, ease } = coming ? MOVE.in : button && way === 'minimise' ? MOVE.minimise : MOVE.close;
    let away = closed(page);
    if (coming && (pressed || button)) away = shrunkTo(pressed ?? spotOf(button!), page);
    else if (way === 'minimise' && button) away = shrunkTo(spotOf(button), page);
    main = run(
      [{ transform: from?.transform ?? (coming ? away : there) }, { transform: coming ? there : away }],
      ms,
      ease
    );
    // Solid while it is large enough to see.
    if (coming) run([{ opacity: from?.opacity ?? 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1 }], ms);
    else if (ms === MOVE.minimise.ms)
      run([{ opacity: from?.opacity ?? 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], ms);
    else run([{ opacity: from?.opacity ?? 1 }, { opacity: 0 }], ms);
  }
  main.onfinish = onDone;

  return () => {
    main.onfinish = null;
    const { transform, opacity } = getComputedStyle(el);
    for (const animation of running) animation.cancel();
    return { transform, opacity };
  };
}
