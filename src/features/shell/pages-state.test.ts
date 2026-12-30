import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrange, land, type Layer } from './layers.ts';
import { behind, isPage, NO_PAGES, pathOf, visit, type Leave, type Pages } from './pages-state.ts';

// The address table of docs/mrs/024-pages-over-home.md, row by row. Run by scripts/check.sh.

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
  assert.deepEqual(opened(B), { front: B, open: [B], recent: [B], up: [B] });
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

test('one page has one address, whatever its capitals and last slash', () => {
  assert.equal(pathOf('/About/'), '/about');
  assert.equal(pathOf('/'), '/');
  assert.equal(pathOf('/Projects/2//'), '/projects/2');
});

// --- Layers --------------------------------------------------------------------------------------------------------

type Step = { pages: Pages; layers: Layer[] };
const start: Step = { pages: NO_PAGES, layers: [] };
const step = (
  s: Step,
  path: string,
  { how, instant = false }: { how?: Leave['how']; instant?: boolean } = {}
): Step => {
  const pages = go(s.pages, path, how && { page: s.pages.front!, how });
  const leaving = how !== undefined || pages.front === null;
  return {
    pages,
    layers: arrange(s.layers, { before: s.pages, after: pages, instant, leaving, opening: 'dark' }),
  };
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

test('there is never more than one page for the browser to scroll', () => {
  const moves = [A, B, '/', C, 'minimise', B, 'close', A, '/nowhere', C, 'minimise', 'close', 'minimise'];
  for (let seed = 0; seed < 64; seed++) {
    let s = start;
    moves.forEach((move, i) => {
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
    assert.deepEqual(shown, s.pages.front === null ? [] : [s.pages.front]);
  }
});
