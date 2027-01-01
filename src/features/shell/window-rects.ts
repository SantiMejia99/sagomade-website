// Where small windows lie and how large they may be. No imports, so that `node --test` can run it as it is.

export type Rect = { x: number; y: number; w: number; h: number };
export type Screen = { w: number; h: number };

export const WINDOW = {
  room: { w: 768, h: 600 }, // a smaller screen shows every page full
  top: 56, // the logo and dock: windows stay below them
  bar: 48, // the title bar, as in windows.css
  least: { w: 360, h: 280 },
  first: { w: 940, h: 680 },
  firstWide: 1160,
  step: 28, // each new one this much further down and right
  apart: 16, // from the screen's edges, for a new one
  reach: 140, // of its width stays on the screen
  key: 24, // px an arrow key moves or resizes it
};

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));

export const hasRoom = (s: Screen) => s.w >= WINDOW.room.w && s.h >= WINDOW.room.h;

export const fullRect = (s: Screen): Rect => ({ x: 0, y: 0, w: s.w, h: s.h });

/** For a page made small for the first time: centred, a step further than the `nth` windows before it, and wholly in view. */
export function firstRect(nth: number, s: Screen, wide: boolean): Rect {
  const { top, least, first, firstWide, step, apart } = WINDOW;
  const w = clamp(Math.min(wide ? firstWide : first.w, s.w - 96), least.w, s.w - 2 * apart);
  const h = clamp(Math.min(first.h, s.h - 130), least.h, s.h - top - 2 * apart);
  const by = (nth % 5) * step;
  const whole = (n: number, from: number, to: number) => Math.round(clamp(n, from, to));
  return {
    w,
    h,
    x: whole((s.w - w) / 2 + by, apart, s.w - w - apart),
    y: whole((s.h + top - h) / 2 + by, top + apart, s.h - h - apart),
  };
}

/** Keeps the size possible and the title bar within reach, whatever the screen does. */
export function fitRect(r: Rect, s: Screen): Rect {
  const { top, bar, least, reach } = WINDOW;
  const w = clamp(r.w, least.w, s.w);
  const h = clamp(r.h, least.h, s.h - top);
  return { w, h, x: clamp(r.x, reach - w, s.w - reach), y: clamp(r.y, top, s.h - bar) };
}

/** Dragged by an edge or corner ('n', 'se', ...): the opposite side holds still. */
export function resizeRect(start: Rect, side: string, dx: number, dy: number, s: Screen): Rect {
  const { top, least } = WINDOW;
  let { x, y, w, h } = start;
  if (side.includes('e')) w = clamp(start.w + dx, least.w, s.w - start.x);
  if (side.includes('s')) h = clamp(start.h + dy, least.h, s.h - start.y);
  if (side.includes('w')) {
    w = clamp(start.w - dx, least.w, start.x + start.w);
    x = start.x + start.w - w;
  }
  if (side.includes('n')) {
    h = clamp(start.h - dy, least.h, start.y + start.h - top);
    y = start.y + start.h - h;
  }
  return { x, y, w, h };
}
