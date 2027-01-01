import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstRect, fitRect, hasRoom, resizeRect, WINDOW, type Rect } from './window-rects.ts';

const SCREENS = [
  { w: 1920, h: 1080 },
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 768, h: 600 },
];

test('new windows are wholly in view, below the logo and dock, each in another place', () => {
  for (const s of SCREENS)
    for (const wide of [false, true]) {
      const rects: Rect[] = [];
      for (let n = 0; n < 7; n++) rects.push(firstRect(rects, s, wide));
      for (const r of rects) {
        assert.ok(r.x >= WINDOW.apart && r.x + r.w <= s.w - WINDOW.apart, JSON.stringify({ s, r }));
        assert.ok(r.y >= WINDOW.top + WINDOW.apart && r.y + r.h <= s.h - WINDOW.apart, JSON.stringify({ s, r }));
      }
      assert.notDeepEqual(rects[0], rects[1]);
    }
});

test('a new window takes the place of one that was closed or moved, never on top of another', () => {
  const s = SCREENS[1];
  const [a, b] = [firstRect([], s, false), firstRect([firstRect([], s, false)], s, false)];
  assert.equal(b.y - a.y, WINDOW.step);
  assert.deepEqual(firstRect([b], s, false), a);
  assert.deepEqual(firstRect([{ ...a, x: a.x + 300 }], s, false), a);
  assert.equal(firstRect([a], s, true).y, b.y); // About is wider, its title bar would cover the other's
});

test('the title bar stays within reach on every screen, and the place comes back with the room', () => {
  const far: Rect[] = [
    { x: 5000, y: 5000, w: 940, h: 680 },
    { x: -5000, y: -5000, w: 3000, h: 3000 },
  ];
  for (const s of SCREENS)
    for (const r of far.map(r => fitRect(r, s))) {
      assert.ok(r.x + r.w >= WINDOW.reach && r.x <= s.w - WINDOW.reach);
      assert.ok(r.y >= WINDOW.top && r.y <= s.h - WINDOW.bar);
      assert.ok(r.w <= s.w && r.h <= s.h - WINDOW.top);
    }
  const mine = { x: 700, y: 200, w: 900, h: 600 };
  assert.deepEqual(fitRect(mine, SCREENS[0]), mine);
});

test('resizing holds the opposite side still and stops at the least size and the edges', () => {
  const s = SCREENS[1];
  const start = { x: 200, y: 150, w: 800, h: 500 };
  for (const side of ['n', 'e', 's', 'w', 'ne', 'se', 'sw', 'nw'])
    for (const by of [-3000, -50, 0, 50, 3000]) {
      const r = resizeRect(start, side, by, by, s);
      if (!side.includes('w')) assert.equal(r.x, start.x);
      if (!side.includes('n')) assert.equal(r.y, start.y);
      if (side.includes('w')) assert.equal(r.x + r.w, start.x + start.w);
      if (side.includes('n')) assert.equal(r.y + r.h, start.y + start.h);
      assert.ok(r.w >= WINDOW.least.w && r.h >= WINDOW.least.h);
      assert.ok(r.x >= 0 && r.y >= WINDOW.top && r.x + r.w <= s.w && r.y + r.h <= s.h);
    }
});

test('windows need a screen of a tablet or larger', () => {
  assert.ok(hasRoom({ w: 768, h: 600 }));
  assert.ok(!hasRoom({ w: 767, h: 900 }));
  assert.ok(!hasRoom({ w: 844, h: 390 })); // a phone on its side
});
