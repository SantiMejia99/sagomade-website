// At another width the same text lies somewhere else. So a page that changes shape is held by the paragraph being read.

type Reading = {
  el: Element;
  part: number; // of its height that is above the line already
  below: number; // or how far below the line it starts
};

const SKIPPED = ['fixed', 'absolute', 'sticky'];

/** What lies at `line`, in px from the top of the screen. */
export function readingAt(body: Element, line: number): Reading {
  let el = body;
  for (;;) {
    const next = [...el.children].find(child => {
      const r = child.getBoundingClientRect();
      return r.height > 0 && r.bottom > line && !SKIPPED.includes(getComputedStyle(child).position);
    });
    if (!next || getComputedStyle(next).display.startsWith('inline')) break;
    el = next;
  }
  const r = el.getBoundingClientRect();
  return { el, part: r.top < line ? (line - r.top) / r.height : 0, below: Math.max(0, r.top - line) };
}

/** How much further the page has to scroll to have it at `line` again. */
export function awayFrom({ el, part, below }: Reading, line: number) {
  const r = el.getBoundingClientRect();
  return r.top + part * r.height - below - line;
}

export type { Reading };
