import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { animate } from 'motion/react';
import type { Layer } from './layers';
import { prefersStill } from './movement';
import { awayFrom, readingAt, type Reading } from './reading-place';
import { keepPlace, placeOf } from './scroll-places';
import { firstRect, fitRect, fullRect, hasRoom, resizeRect, WINDOW, type Rect } from './window-rects';

/**
 * The shape a page has now. `bar`: how far its title bar is out, from 0 for a full page to 1 for a window. `width`: what its
 * content is laid out for, if that is not the width it has: the content is then scaled to fit.
 */
type Shape = { rect: Rect; bar: number; width?: number };

const CHANGE = { type: 'spring', duration: 0.45, bounce: 0 } as const;
const NUDGE = { type: 'spring', duration: 0.2, bounce: 0 } as const;
const FADE_MS = 120; // instead of both with reduced motion
const DISSOLVE_MS = 170; // from the old layout into the new one, while it changes shape
const READ_AT = 64; // how far down text is read from: under the logo and dock, or the title bar

const screenNow = () => ({ w: window.innerWidth, h: window.innerHeight });
const lineOf = ({ rect }: Shape) => rect.y + READ_AT;

const mix = (a: Shape, b: Shape, t: number): Shape => {
  const at = (from: number, to: number) => from + (to - from) * t;
  return {
    rect: {
      x: at(a.rect.x, b.rect.x),
      y: at(a.rect.y, b.rect.y),
      w: at(a.rect.w, b.rect.w),
      h: at(a.rect.h, b.rect.h),
    },
    bar: at(a.bar, b.bar),
  };
};

const shapeView = (view: HTMLElement, { rect, bar }: Shape, width?: number) => {
  const { style } = view;
  if (!width) {
    if (style.width) style.width = style.height = style.right = style.bottom = style.transform = '';
    return;
  }
  const scale = rect.w / width;
  style.right = style.bottom = 'auto';
  style.width = `${width}px`;
  style.height = `${(rect.h - bar * WINDOW.bar) / scale}px`;
  style.transform = `scale(${scale})`;
};

/** Counts from 0 to 1. Stopping it can bring one more update, when the page has its next layout already: that one is dropped. */
function run(how: typeof CHANGE | typeof NUDGE, onUpdate: (t: number) => void, onComplete: () => void) {
  let stopped = false;
  const running = animate(0, 1, { ...how, onUpdate: t => stopped || onUpdate(t), onComplete });
  return () => {
    stopped = true;
    running.stop();
  };
}

/** A picture of the page as it is now, to dissolve from. */
function copyOf(view: HTMLElement, scrollTop: number) {
  const copy = view.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.ariaHidden = 'true';
  const originals = view.querySelectorAll<HTMLElement>('img, canvas, video');
  copy.querySelectorAll<HTMLElement>('img, canvas, video').forEach((el, i) => {
    const original = originals[i];
    if (el instanceof HTMLImageElement && original instanceof HTMLImageElement) {
      el.loading = 'eager';
      el.decoding = 'sync';
      el.removeAttribute('srcset');
      if (original.currentSrc) el.src = original.currentSrc;
    } else if (el instanceof HTMLCanvasElement && original instanceof HTMLCanvasElement) {
      if (original.width && original.height) el.getContext('2d')?.drawImage(original, 0, 0);
    } else el.removeAttribute('autoplay');
  });
  view.after(copy);
  copy.querySelector('.shell-page-scroll')!.scrollTop = scrollTop;
  return copy;
}

type Options = {
  layer: Layer;
  /** How many windows there were before this one. */
  nth: number;
  onLanded: (id: number) => void;
};

/**
 * A page as a window: how it gets there from full and back, and moving and resizing it. All of it is written straight to the
 * elements, so nothing renders while it moves. While `framed`, the page has its own scroll container.
 */
export function useWindowFrame({ layer, nth, onLanded }: Options) {
  const { id, path, at, small, instant } = layer;
  const pageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);

  // A window put away while it was still growing goes as it is.
  const [held, setHeld] = useState(false);
  const framed = small || at === 'grow' || (at === 'out' && held);
  if (at !== 'out' && held !== framed) setHeld(framed);

  const shape = useRef<Shape | null>(null); // null while it is a full page
  const wanted = useRef<Rect | null>(null); // where it was put, also when the screen is too small for that now
  const hidden = useRef(true);
  const crossing = useRef<Reading | null>(null);
  const changing = useRef<{ stop: () => void } | null>(null);
  const gesture = useRef<{ side: string; x: number; y: number; from: Rect; reading?: Reading; moved: boolean } | null>(
    null
  );
  const first = useRef(nth);
  useLayoutEffect(() => {
    first.current = nth;
  }, [nth]);

  const put = useCallback(
    (next: Shape, reading?: Reading) => {
      const { style } = pageRef.current!;
      const last = shape.current;
      shape.current = next;
      const { x, y, w, h } = next.rect;
      style.transform = `translate(${x}px, ${y}px)`;
      if (last?.rect.w !== w) style.width = `${w}px`;
      if (last?.rect.h !== h) style.height = `${h}px`;
      if (last?.bar !== next.bar) style.setProperty('--window', String(next.bar));
      if (!scroller) return;
      shapeView(scroller.parentElement!, next, next.width);
      const scale = next.width ? w / next.width : 1;
      if (reading) scroller.scrollTop += awayFrom(reading, lineOf(next)) / scale;
    },
    [scroller]
  );

  const windowShape = useCallback((): Shape => {
    const screen = screenNow();
    wanted.current ??= firstRect(first.current, screen, path === '/about');
    return { rect: fitRect(wanted.current, screen), bar: 1 };
  }, [path]);

  /** Read at the top of the page stays there: only what is further down is held by its paragraph. */
  const reading = useCallback(
    () => (scroller && scroller.scrollTop > 0 ? readingAt(bodyRef.current!, lineOf(shape.current!)) : undefined),
    [scroller]
  );

  /** Moves the window, or resizes it a little, with its content following. */
  const nudge = useCallback(() => {
    changing.current?.stop();
    const from = shape.current!;
    const text = reading();
    if (prefersStill()) {
      put(windowShape(), text);
      return;
    }
    const stop = run(
      NUDGE,
      t => put(mix(from, windowShape(), t), text),
      () => (changing.current = null)
    );
    changing.current = {
      stop: () => {
        changing.current = null;
        stop();
      },
    };
  }, [put, reading, windowShape]);

  /**
   * From full to a window, or back. Laying the page out for every width on the way would make its text jump about. So it is
   * laid out once, for where it goes, and scaled on the way there, while a picture of the old layout dissolves over it.
   */
  const change = useCallback(
    (to: () => Shape, onDone?: () => void) => {
      changing.current?.stop();
      const view = scroller!.parentElement!;
      const from = shape.current!;
      const becomesSmall = view.hasAttribute('data-small');
      const still = prefersStill();
      // As it was, once more.
      view.toggleAttribute('data-small', !becomesSmall);
      const text = reading();
      const copy = still ? null : copyOf(view, scroller!.scrollTop);
      view.toggleAttribute('data-small', becomesSmall);
      const fade = copy?.animate({ opacity: [1, 0] }, { duration: DISSOLVE_MS, easing: 'ease-out', fill: 'forwards' });
      if (fade) fade.onfinish = () => copy!.remove();

      const finish = () => {
        changing.current = null;
        copy?.remove();
        put(to(), text);
        onDone?.();
      };
      if (still) {
        pageRef.current!.animate({ opacity: [0, 1] }, FADE_MS);
        finish();
        return;
      }
      const move = (t: number) => {
        const goal = to();
        const now = { ...mix(from, goal, t), width: goal.rect.w };
        put(now, text);
        if (copy?.isConnected) shapeView(copy, now, from.width ?? from.rect.w);
      };
      move(0);
      const stop = run(CHANGE, move, finish);
      changing.current = {
        stop: () => {
          changing.current = null;
          stop();
          copy?.remove();
        },
      };
    },
    [put, reading, scroller]
  );

  useLayoutEffect(() => {
    const wasHidden = hidden.current;
    hidden.current = at === 'away';
    const text = crossing.current;
    crossing.current = null;

    if (!framed) {
      if (!shape.current) return;
      shape.current = null;
      for (const name of ['transform', 'width', 'height', '--window']) pageRef.current!.style.removeProperty(name);
      // The browser window got too small for windows: the document takes over at the same paragraph.
      if (scroller) shapeView(scroller.parentElement!, { rect: fullRect(screenNow()), bar: 0 });
      if (text && at === 'base') {
        const top = bodyRef.current!.getBoundingClientRect().top;
        keepPlace(path, awayFrom(text, READ_AT) - top);
      }
      return;
    }
    if (!scroller || at === 'away' || at === 'out') return;

    const fromFull = !shape.current;
    if (small && (wasHidden || (fromFull && instant))) {
      put(windowShape());
      scroller.scrollTop = placeOf(path);
      if (text) put(windowShape(), text);
      return;
    }
    if (fromFull) {
      put({ rect: fullRect(screenNow()), bar: 0 });
      scroller.scrollTop = placeOf(path);
    }
    if (small && at === 'up') {
      const { rect, bar } = shape.current!;
      const to = windowShape();
      if (bar === 1 && rect.x === to.rect.x && rect.y === to.rect.y && rect.w === to.rect.w && rect.h === to.rect.h)
        return;
      change(windowShape);
    } else if (at === 'grow') {
      change(
        () => ({ rect: fullRect(screenNow()), bar: 0 }),
        () => {
          keepPlace(path, scroller.scrollTop);
          onLanded(id);
        }
      );
    }
    return () => changing.current?.stop();
  }, [id, path, at, small, instant, framed, scroller, put, windowShape, change, onLanded]);

  // Where a window is in its page, for when it comes back.
  useEffect(() => {
    if (!framed || at === 'away' || !scroller) return;
    const save = () => keepPlace(path, scroller.scrollTop);
    scroller.addEventListener('scroll', save, { passive: true });
    return () => scroller.removeEventListener('scroll', save);
  }, [framed, at, path, scroller]);

  // The browser's own window is resized. Heard first, while the page still has the shape it had.
  useEffect(() => {
    if (at !== 'up' && at !== 'base') return;
    let room = hasRoom(screenNow());
    const refit = () => {
      gesture.current = null;
      const next = hasRoom(screenNow());
      if (next !== room) {
        room = next;
        const line = shape.current ? lineOf(shape.current) : READ_AT;
        const scrolled = shape.current ? scroller!.scrollTop : window.scrollY;
        crossing.current = scrolled > 0 ? readingAt(bodyRef.current!, line) : null;
        if (!scrolled) keepPlace(path, 0);
      } else if (at === 'up' && shape.current && !changing.current) put(windowShape(), reading());
    };
    window.addEventListener('resize', refit, true);
    return () => window.removeEventListener('resize', refit, true);
  }, [at, path, scroller, put, windowShape, reading]);

  /* ── Moving and resizing. `side`: an edge or corner, or '' for the title bar ── */

  const begin = (side: string) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || at !== 'up') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    changing.current?.stop();
    const text = reading();
    const { rect } = shape.current!;
    put({ rect, bar: 1 }, text);
    gesture.current = { side, x: e.clientX, y: e.clientY, from: rect, reading: text, moved: false };
  };
  const follow = (e: PointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.moved && !dx && !dy) return;
    g.moved = true;
    const { side, from } = g;
    if (!side) put({ rect: fitRect({ ...from, x: from.x + dx, y: from.y + dy }, screenNow()), bar: 1 });
    else put({ rect: resizeRect(from, side, dx, dy, screenNow()), bar: 1 }, g.reading);
  };
  const end = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g?.moved) return;
    wanted.current = shape.current!.rect;
  };
  const drag = (side: string) => ({
    onPointerDown: begin(side),
    onPointerMove: follow,
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  });

  const onArrow = (e: KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step || at !== 'up' || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    const [dx, dy] = step.map(s => s * WINDOW.key);
    const { rect } = windowShape();
    const screen = screenNow();
    wanted.current = e.shiftKey
      ? resizeRect(rect, 'se', dx, dy, screen)
      : fitRect({ ...rect, x: rect.x + dx, y: rect.y + dy }, screen);
    nudge();
  };

  // Closed or put away in the middle of a drag.
  useEffect(
    () => () => {
      gesture.current = null;
    },
    [at]
  );

  /** Where a movement in or out starts or ends: its window, or null for the whole screen. */
  const place = useCallback(() => shape.current?.rect ?? null, []);

  return { framed, scroller, pageRef, bodyRef, setScroller, drag, onArrow, place };
}
