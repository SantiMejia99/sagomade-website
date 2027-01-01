// The home holds still while something else needs the whole machine: a window that is moved, resized or scrolled. Drawing it
// keeps the graphics chip busy, and a window has to follow the hand in every frame.

const holders = new Set<symbol>();
let until = 0;

/** Holds it until the function it returns is called. */
export function holdHome() {
  const me = Symbol();
  holders.add(me);
  return () => void holders.delete(me);
}

export function holdHomeFor(ms: number) {
  until = Math.max(until, performance.now() + ms);
}

export const isHomeHeld = (now: number) => holders.size > 0 || now < until;

/** Runs when the browser has nothing else to do. Returns how to call it off. */
export function whenIdle(run: () => void) {
  if (!('requestIdleCallback' in window)) {
    const timer = setTimeout(run, 50);
    return () => clearTimeout(timer);
  }
  const id = requestIdleCallback(run, { timeout: 2000 });
  return () => cancelIdleCallback(id);
}
