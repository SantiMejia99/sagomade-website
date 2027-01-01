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

/** The shape a page has now. `bar`: how far its title bar is out, from 0 for a full page to 1 for a window. */
type Shape = { rect: Rect; bar: number };

const CHANGE = { type: 'spring', duration: 0.45, bounce: 0 } as const;
const NUDGE = { type: 'spring', duration: 0.2, bounce: 0 } as const;
const FADE_MS = 120; // instead of both with reduced motion
const BAR = 48; // the title bar's height, as in shell.css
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

/** What changes with the title bar: the window, the title bar and what is under it. */
const partsOf = (page: HTMLElement) => [
  page,
  ...page.querySelectorAll<HTMLElement>(':scope > :is(.shell-titlebar, .shell-page-view)'),
];

/** How wide the page's content is on screen: its column, or all of it where it has none. */
function columnOf(body: HTMLElement) {
  const column = body.querySelector<HTMLElement>('.page-column, .about-grid, .story-chapter') ?? body;
  const { paddingLeft, paddingRight } = getComputedStyle(column);
  const { width } = column.getBoundingClientRect();
  return (width / column.offsetWidth) * (column.offsetWidth - parseFloat(paddingLeft) - parseFloat(paddingRight));
}

/** Counts from 0 to 1. Stopping it can bring one more update, when the page has its next layout already: that one is dropped. */
function run(how: typeof CHANGE | typeof NUDGE, onUpdate: (t: number) => void, onComplete: () => void) {
  let stopped = false;
  const running = animate(0, 1, { ...how, onUpdate: t => stopped || onUpdate(t), onComplete });
  return () => {
    stopped = true;
    running.stop();
  };
}

/** What the pages do when the browser's own window is resized, while they still have the shape they had. */
const refits = new Set<() => void>();
/** Calls back after them, in this order on purpose: what they have read must be known before anything renders again. */
export function onResized(notify: () => void) {
  const onResize = () => {
    for (const refit of refits) refit();
    notify();
  };
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}

/** Where the windows are, also those that are minimised, by the id of their layer. */
const places = new Map<number, Rect>();

type Options = {
  layer: Layer;
  onLanded: (id: number) => void;
};

/**
 * A page as a window: how it gets there from full and back, and moving and resizing it. All of it is written straight to the
 * elements, so nothing renders while it moves. While `framed`, the page has its own scroll container.
 */
export function useWindowFrame({ layer, onLanded }: Options) {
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
  const lastRead = useRef<Reading | null>(null);
  const changing = useRef<{ stop: () => void } | null>(null);
  const above = useRef(0); // px of the page kept ready above what its window shows, while it changes shape
  const gesture = useRef<{ side: string; x: number; y: number; from: Rect; reading?: Reading; moved: boolean } | null>(
    null
  );
  useEffect(() => () => void places.delete(id), [id]);

  const put = useCallback(
    (next: Shape, reading?: Reading) => {
      const { style } = pageRef.current!;
      const last = shape.current;
      shape.current = next;
      const { x, y, w, h } = next.rect;
      style.transform = `translate(${x}px, ${y}px)`;
      if (last?.rect.w !== w) style.width = `${w}px`;
      if (last?.rect.h !== h) style.height = `${h}px`;
      if (last?.bar !== next.bar)
        for (const part of partsOf(pageRef.current!)) part.style.setProperty('--window', String(next.bar));
      if (!scroller) return;
      if (reading) scroller.scrollTop += awayFrom(reading, lineOf(next));
    },
    [scroller]
  );

  const windowShape = useCallback((): Shape => {
    const screen = screenNow();
    wanted.current ??= firstRect([...places.values()], screen, path === '/about');
    places.set(id, wanted.current);
    return { rect: fitRect(wanted.current, screen), bar: 1 };
  }, [id, path]);

  /**
   * What is read. At the top of the page that is its top: only what is further down is held by its paragraph. As long as
   * nobody scrolls it stays the same one, because in another shape others can lie beside it.
   */
  const readAt = useCallback((line: number) => {
    const last = lastRead.current;
    if (!last?.el.isConnected || Math.abs(awayFrom(last, line)) > 1.5)
      lastRead.current = readingAt(bodyRef.current!, line);
    return lastRead.current!;
  }, []);
  const reading = useCallback(() => {
    if (!scroller || scroller.scrollTop + above.current <= 0) return;
    return readAt(lineOf(shape.current!));
  }, [scroller, readAt]);

  /** The page's content fills its window again, also after a change that was stopped on the way. */
  const settle = useCallback(() => {
    const view = scroller?.parentElement;
    if (!view?.hasAttribute('data-changing')) return;
    view.removeAttribute('data-changing');
    scroller!.removeAttribute('style');
    scroller!.scrollTop += above.current;
    above.current = 0;
  }, [scroller]);

  /** Moves the window, or resizes it a little, with its content following. */
  const nudge = useCallback(() => {
    changing.current?.stop();
    const from = shape.current!;
    const text = reading();
    settle();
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
  }, [put, reading, settle, windowShape]);

  /**
   * From full to a window, or back. The page is laid out once, as it will be, and only scaled on the way, so that no frame has
   * text to set or pictures to draw again. It starts with its column as wide as it was, and what is read, or the middle of a
   * page that is at its top, goes evenly from where it was to where it will be.
   */
  const change = useCallback(
    (to: () => Shape, onDone?: () => void) => {
      changing.current?.stop();
      const body = bodyRef.current!;
      const view = scroller!.parentElement!;
      const from = shape.current!;
      if (prefersStill()) {
        const text = reading();
        settle();
        pageRef.current!.animate({ opacity: [0, 1] }, FADE_MS);
        put(to(), text);
        onDone?.();
        return;
      }

      // How it was. One that was stopped on the way is still as it was then.
      const small = view.hasAttribute('data-small');
      view.toggleAttribute('data-small', !small);
      const text = reading();
      const held = text ?? readingAt(body, from.rect.y + from.rect.h / 2);
      const column = columnOf(body);
      view.toggleAttribute('data-small', small);
      const start = { y: text ? READ_AT : from.rect.h / 2, scale: 1 };

      // How it will be.
      settle();
      const goal = to();
      put(goal, text);
      start.scale = column / columnOf(body);
      const end = { y: awayFrom(held, goal.rect.y), scale: 1 };
      const size = { w: goal.rect.w, h: goal.rect.h - goal.bar * BAR };

      const placeAt = (t: number) => {
        const now = mix(from, goal, t);
        const scale = start.scale + (end.scale - start.scale) * t;
        const y = start.y + (end.y - start.y) * t - now.bar * BAR - scale * (end.y - goal.bar * BAR);
        return { now, scale, x: (now.rect.w - scale * size.w) / 2, y };
      };
      // On the way more of the page may show than in the end.
      let over = 0;
      let under = 0;
      for (let t = 0; t <= 1; t += 0.125) {
        const { now, scale, y } = placeAt(t);
        over = Math.max(over, y / scale);
        under = Math.max(under, (now.rect.h - now.bar * BAR - y) / scale - size.h);
      }
      const { scrollTop, scrollHeight } = scroller!;
      over = Math.min(Math.ceil(over), Math.floor(scrollTop));
      under = Math.max(0, Math.min(Math.ceil(under), scrollHeight - Math.ceil(scrollTop) - size.h));
      view.setAttribute('data-changing', '');
      Object.assign(scroller!.style, {
        inset: `${-over}px auto auto 0`,
        width: `${size.w}px`,
        height: `${over + size.h + under}px`,
        paddingBottom: `${over + under}px`, // what measures the window's height, see shell.css, keeps its size
        transformOrigin: `0 ${over}px`,
      });
      above.current = over;
      scroller!.scrollTop = scrollTop - over;

      const move = (t: number) => {
        const { now, scale, x, y } = placeAt(t);
        put(now);
        scroller!.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      };
      move(0);
      const stop = run(CHANGE, move, () => {
        changing.current = null;
        settle();
        put(to());
        onDone?.();
      });
      changing.current = {
        stop: () => {
          changing.current = null;
          stop();
        },
      };
    },
    [put, reading, scroller, settle]
  );

  useLayoutEffect(() => {
    const wasHidden = hidden.current;
    hidden.current = at === 'away';
    // Kept for a window that shows again only once there is room for it, or as a full page.
    const text = crossing.current;
    if (at !== 'away') crossing.current = null;

    if (!framed) {
      if (!shape.current && !text) return;
      shape.current = null;
      for (const name of ['transform', 'width', 'height']) pageRef.current!.style.removeProperty(name);
      for (const part of partsOf(pageRef.current!)) part.style.removeProperty('--window');
      // The browser window got too small for windows: the document takes over at the same paragraph.
      settle();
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
  }, [id, path, at, small, instant, framed, scroller, put, windowShape, change, settle, onLanded]);

  // Where a window is in its page, for when it comes back.
  useEffect(() => {
    if (!framed || at === 'away' || !scroller) return;
    const save = () => {
      if (changing.current || above.current) return;
      keepPlace(path, scroller.scrollTop);
    };
    scroller.addEventListener('scroll', save, { passive: true });
    return () => scroller.removeEventListener('scroll', save);
  }, [framed, at, path, scroller]);

  // The browser's own window is resized.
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
        crossing.current = scrolled > 0 ? readAt(line) : null;
        if (!scrolled) keepPlace(path, 0);
      } else if (at === 'up' && shape.current && !changing.current) put(windowShape(), reading());
    };
    refits.add(refit);
    return () => void refits.delete(refit);
  }, [at, path, scroller, put, windowShape, reading, readAt]);

  /* ── Moving and resizing. `side`: an edge or corner, or '' for the title bar ── */

  const begin = (side: string) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || at !== 'up') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    changing.current?.stop();
    const text = reading();
    const { rect } = shape.current!;
    settle();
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
    places.set(id, wanted.current);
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
