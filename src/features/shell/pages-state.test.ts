import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrange, land, type Layer } from './layers.ts';
import { behind, isPage, NO_PAGES, pathOf, reshape, visit, type Leave, type Pages } from './pages-state.ts';

// The address tables of docs/mrs/024-pages-over-home.md and 029-small-windows.md, row by row. Run by scripts/check.sh.

const IDS = [1, 2, 3];
const [A, B, C] = ['/projects/1', '/projects/2', '/about'];

const go = (pages: Pages, path: string, leave?: Leave) => visit(pages, path, isPage(path, IDS), leave);
const opened = (...paths: string[]) => paths.reduce((pages, path) => go(pages, path), NO_PAGES);
/** What the dock's buttons and Escape do: put the front page away and go to what is behind it. */
const leave = (pages: Pages, how: Leave['how']) => go(pages, behind(pages), { page: pages.front!, how });

test('opening a page puts it in front and in the dock', () => {
  const pages = opened(A, B);
  assert.equal(pages.front, B);
  assert.deepEqual(pages.open, [A, B]);
});

test('switching to an open page keeps the order of the dock', () => {
  const pages = opened(A, B, C, A);
  assert.equal(pages.front, A);
  assert.deepEqual(pages.open, [A, B, C]);
  assert.deepEqual(pages.recent, [B, C, A]);
});

test('choosing the page already in front changes nothing', () => {
  const pages = opened(A, B);
  assert.equal(go(pages, B), pages);
  assert.equal(go(NO_PAGES, '/'), NO_PAGES);
});

test('minimising shows the page behind, then the one behind that, then the home', () => {
  let pages = opened(A, B, C);
  for (const front of [B, A, null]) {
    pages = leave(pages, 'minimise');
    assert.equal(pages.front, front);
  }
  assert.deepEqual(pages.open, [A, B, C]);
});

test('closing also takes the page out of the dock', () => {
  let pages = leave(opened(A, B, C), 'close');
  assert.equal(pages.front, B);
  assert.deepEqual(pages.open, [A, B]);
  pages = leave(leave(pages, 'close'), 'close');
  assert.deepEqual(pages, NO_PAGES);
});

test('the logo minimises every page, so the next one minimised leads home', () => {
  const home = go(opened(A, B, C), '/');
  assert.equal(home.front, null);
  assert.deepEqual(home.open, [A, B, C]);
  assert.equal(behind(go(home, B)), '/');
});

test('back and forward bring a page to the front, and open it again if it was closed', () => {
  assert.equal(go(opened(A, B), A).front, A);
  const closed = leave(opened(A, B), 'close');
  assert.deepEqual(go(closed, B).open, [A, B]);
  assert.equal(go(closed, B).front, B);
});

test('back to the home minimises, and forward brings the page back', () => {
  const home = go(opened(A), '/');
  assert.deepEqual(home.open, [A]);
  assert.equal(go(home, A).front, A);
});

test('a shared link opens that page only', () => {
  assert.deepEqual(opened(B), { front: B, open: [B], recent: [B], up: [B], small: [] });
});

test('an unknown address is in front without a place in the dock', () => {
  for (const path of ['/nowhere', '/projects/99', '/projects/', '/projects/1/more']) {
    const pages = opened(A, path);
    assert.equal(pages.front, path);
    assert.deepEqual(pages.open, [A]);
    assert.equal(leave(pages, 'close').front, A);
  }
  assert.equal(behind(opened('/nowhere')), '/');
});

test('making the front page small or full again keeps its address', () => {
  const small = reshape(opened(A, B), true);
  assert.equal(small.front, B);
  assert.deepEqual(small.small, [B]);
  assert.equal(reshape(small, true), small);
  assert.deepEqual(reshape(small, false).small, []);
  assert.equal(reshape(NO_PAGES, true), NO_PAGES);
  const nowhere = opened('/nowhere');
  assert.equal(reshape(nowhere, true), nowhere);
});

test('a small window has windows and the home behind it, never a full page', () => {
  const one = reshape(opened(A, B), true);
  assert.equal(behind(one), '/');
  const two = reshape(go(one, C), true);
  assert.deepEqual(two.up, [B, C]);
  assert.equal(behind(two), B);
  assert.equal(behind(go(two, B)), C);
  // A full page over them, put away again, shows them as they were.
  const full = go(two, A);
  assert.deepEqual(full.up, [B, C, A]);
  assert.deepEqual(leave(full, 'minimise').up, [B, C]);
  assert.equal(leave(full, 'minimise').front, C);
  // One of them chosen in the dock instead: the full page goes there.
  assert.deepEqual(go(full, B).up, [C, B]);
});

test('a small window stays one until it is closed', () => {
  const small = reshape(opened(A), true);
  assert.deepEqual(leave(small, 'minimise').small, [A]);
  assert.deepEqual(go(go(small, '/'), A).small, [A]);
  assert.deepEqual(go(leave(small, 'close'), A).small, []);
});

test('one page has one address, whatever its capitals and last slash', () => {
  assert.equal(pathOf('/About/'), '/about');
  assert.equal(pathOf('/'), '/');
  assert.equal(pathOf('/Projects/2//'), '/projects/2');
});

// --- Layers --------------------------------------------------------------------------------------------------------

type Step = { pages: Pages; layers: Layer[]; roomy?: boolean };
const start: Step = { pages: NO_PAGES, layers: [] };
const step = (
  s: Step,
  path: string,
  { how, page, instant = false }: { how?: Leave['how']; page?: string; instant?: boolean } = {}
): Step => {
  const pages = go(s.pages, path, how && { page: page ?? s.pages.front!, how });
  const leaving = how !== undefined || pages.front === null;
  return {
    pages,
    layers: arrange(s.layers, { before: s.pages, after: pages, instant, leaving, opening: 'dark', roomy: true }),
  };
};
const shape = (s: Step, toSmall: boolean): Step => {
  const pages = reshape(s.pages, toSmall);
  const change = { before: s.pages, after: pages, instant: false, leaving: false, roomy: true } as const;
  return { pages, layers: arrange(s.layers, { ...change, opening: 'dark' }) };
};
const room = (s: Step, roomy: boolean): Step => {
  const change = { before: s.pages, after: s.pages, instant: true, leaving: false, roomy } as const;
  return { pages: s.pages, layers: arrange(s.layers, { ...change, opening: 'dark' }) };
};
const done = (s: Step, path: string): Step => ({
  ...s,
  layers: land(s.layers, s.layers.find(l => l.path === path)!.id),
});
const at = (s: Step) => Object.fromEntries(s.layers.map(l => [l.path, l.at]));

test('a page comes in over the one before it, which is hidden once covered', () => {
  const one = done(step(start, A), A);
  const two = step(one, B);
  assert.deepEqual(at(two), { [A]: 'base', [B]: 'in' });
  assert.deepEqual(at(done(two, B)), { [A]: 'away', [B]: 'base' });
});

test('minimising moves the page out over the one behind it', () => {
  const two = done(step(done(step(start, A), A), B), B);
  const out = step(two, A, { how: 'minimise' });
  assert.deepEqual(at(out), { [A]: 'base', [B]: 'out' });
  assert.deepEqual(at(done(out, B)), { [A]: 'base', [B]: 'away' });
});

test('a closed page is gone when it is out, and opened again it is a new one', () => {
  const one = done(step(start, A), A);
  const out = step(one, '/', { how: 'close' });
  assert.deepEqual(at(out), { [A]: 'out' });
  assert.deepEqual(done(out, A).layers, []);
  const again = step(out, A);
  assert.equal(again.layers.length, 2);
  assert.notEqual(again.layers[1].id, one.layers[0].id);
});

test('changing your mind turns the page around where it is', () => {
  const coming = step(start, A);
  const back = step(coming, '/');
  assert.deepEqual(at(back), { [A]: 'out' });
  assert.deepEqual(at(step(back, A)), { [A]: 'in' });
  // The page behind, chosen while another comes in over it.
  const two = step(done(step(start, A), A), B);
  assert.deepEqual(at(step(two, A)), { [A]: 'base', [B]: 'out' });
});

test('back and forward change at once', () => {
  const two = step(done(step(start, A), A), B);
  assert.deepEqual(at(step(two, A, { instant: true })), { [A]: 'base', [B]: 'away' });
  assert.deepEqual(at(step(two, '/', { instant: true })), { [A]: 'away', [B]: 'away' });
  assert.deepEqual(at(step(start, C, { instant: true })), { [C]: 'base' });
});

/** A and B as small windows, B in front. */
const windows = () => {
  const a = shape(done(step(start, A), A), true);
  return shape(done(step(a, B), B), true);
};
const over = (s: Step, path: string) => {
  const z = Math.max(...s.layers.filter(l => l.at !== 'away').map(l => l.z));
  return s.layers.find(l => l.path === path)!.z === z;
};

test('a page made small lies over the home, and grows back until it covers it', () => {
  const small = shape(done(step(start, A), A), true);
  assert.deepEqual(at(small), { [A]: 'up' });
  const growing = shape(small, false);
  assert.deepEqual(at(growing), { [A]: 'grow' });
  assert.deepEqual(at(shape(growing, true)), { [A]: 'up' });
  assert.deepEqual(at(done(growing, A)), { [A]: 'base' });
});

test('windows show together, and a full page hides them once it is there', () => {
  const two = windows();
  assert.deepEqual(at(two), { [A]: 'up', [B]: 'up' });
  const full = step(two, C);
  assert.deepEqual(at(full), { [A]: 'up', [B]: 'up', [C]: 'in' });
  const there = done(full, C);
  assert.deepEqual(at(there), { [A]: 'away', [B]: 'away', [C]: 'base' });
  const out = step(there, B, { how: 'minimise' });
  assert.deepEqual(at(out), { [A]: 'up', [B]: 'up', [C]: 'out' });
  assert.ok(over(out, C));
  // Growing one of them hides the other as well.
  assert.deepEqual(at(done(shape(two, false), B)), { [A]: 'away', [B]: 'base' });
});

test('pressing a window brings it to the front without moving it', () => {
  const raised = step(windows(), A);
  assert.deepEqual(at(raised), { [A]: 'up', [B]: 'up' });
  assert.ok(over(raised, A));
});

test('a window minimised, closed or brought back moves alone; the logo puts all away', () => {
  const two = windows();
  const out = step(two, A, { how: 'minimise' });
  assert.deepEqual(at(out), { [A]: 'up', [B]: 'out' });
  assert.deepEqual(at(step(done(out, B), B)), { [A]: 'up', [B]: 'in' });
  assert.deepEqual(at(done(step(done(out, B), B), B)), { [A]: 'up', [B]: 'up' });
  assert.deepEqual(at(step(two, '/')), { [A]: 'out', [B]: 'out' });
});

test('a window further back can be minimised or closed while the one in front stays', () => {
  const two = windows();
  const closed = step(two, B, { how: 'close', page: A });
  assert.equal(closed.pages.front, B);
  assert.deepEqual(closed.pages.open, [B]);
  assert.deepEqual(at(closed), { [A]: 'out', [B]: 'up' });
  assert.ok(over(closed, B));
  assert.deepEqual(at(done(closed, A)), { [B]: 'up' });
  const minimised = step(two, B, { how: 'minimise', page: A });
  assert.deepEqual(minimised.pages.open, [A, B]);
  assert.deepEqual(at(done(minimised, A)), { [A]: 'away', [B]: 'up' });
});

test('from a full page to a window in the dock: one goes out, the other comes in', () => {
  const small = done(step(shape(done(step(start, A), A), true), '/'), A);
  const full = done(step(small, B), B);
  const back = step(full, A);
  assert.deepEqual(at(back), { [A]: 'in', [B]: 'out' });
  assert.ok(over(back, A));
  assert.deepEqual(at(done(done(back, B), A)), { [A]: 'up', [B]: 'away' });
});

test('without room for windows the front one is full, and with room they are back', () => {
  const none = room(windows(), false);
  assert.deepEqual(at(none), { [A]: 'away', [B]: 'base' });
  assert.deepEqual(at(room(none, true)), { [A]: 'up', [B]: 'up' });
});

test('there is never more than one page for the browser to scroll', () => {
  const plain = [A, B, '/', C, 'minimise', B, 'close', A, '/nowhere', C, 'minimise', 'close', 'minimise'];
  const mixed = [
    A,
    'small',
    B,
    'small',
    A,
    C,
    B,
    'full',
    'small',
    'minimise',
    C,
    'small',
    '/nowhere',
    A,
    'close',
    C,
    'full',
  ];
  for (let seed = 0; seed < 128; seed++) {
    const moves = seed < 64 ? plain : mixed;
    let s = start;
    moves.forEach((move, i) => {
      if (move === 'small' || move === 'full') {
        s = shape(s, move === 'small');
        return;
      }
      const how = move === 'minimise' || move === 'close' ? move : undefined;
      if (how && s.pages.front === null) return;
      s = step(s, how ? behind(s.pages) : move, { how });
      assert.ok(s.layers.filter(l => l.at === 'base').length <= 1);
      // Some movements finish before the next step, some do not.
      if ((seed >> i % 6) & 1) for (const l of s.layers) s = { ...s, layers: land(s.layers, l.id) };
      assert.ok(s.layers.filter(l => l.at === 'base').length <= 1);
    });
    for (const l of s.layers) s = { ...s, layers: land(s.layers, l.id) };
    const shown = s.layers.filter(l => l.at !== 'away').map(l => l.path);
    const { front, small, up } = s.pages;
    const expected = front === null ? [] : small.includes(front) ? [...up] : [front];
    assert.deepEqual(shown.sort(), expected.sort());
  }
});
