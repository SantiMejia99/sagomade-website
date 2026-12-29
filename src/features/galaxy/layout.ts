import { hash01 } from '@/components/playground/void-config';
import { DRAFT_CATEGORIES, galaxyProjects } from './categories';
import { GALAXY } from './config';

/**
 * The infinite grid. One block holds every project plus one cell per category; the block repeats in all directions,
 * shifted sideways on each repeat so columns never line up into an obvious pattern. Nothing is placed by hand: each
 * category's projects are moved around until they sit next to their category. More projects or categories make a bigger
 * block. The same data always gives the same grid. A project is 1 unit tall.
 */
export const CLIP_ASPECT = 480 / 376;
export const CELL_W = CLIP_ASPECT + GALAXY.gap.x;
export const CELL_H = 1 + GALAXY.gap.y;

export type Cell = { col: number; row: number };
export type Content = { kind: 'project'; index: number } | { kind: 'category'; index: number } | { kind: 'empty' };

const mod = (a: number, n: number) => ((a % n) + n) % n;

const PROJECTS = galaxyProjects.length;
const CATEGORIES = DRAFT_CATEGORIES.length;

/** The block's shape: room for everything with the fewest spare cells, a little wider than tall. */
function shape() {
  const need = PROJECTS + CATEGORIES;
  let best = { cols: need, rows: 1, score: Infinity };
  for (let rows = 2; rows <= need; rows++) {
    const cols = Math.max(3, Math.ceil(need / rows));
    const score = (cols * rows - need) * 0.25 + Math.abs(Math.log((cols * CELL_W) / (rows * CELL_H) / 1.45));
    if (score < best.score) best = { cols, rows, score };
  }
  return best;
}

export const { cols: COLS, rows: ROWS } = shape();
export const SHIFT = Math.floor(COLS / 2);

/** Shortest way from one cell of the block to another, across its repeats. */
function wayTo(from: number, to: number): Cell {
  let best = { col: 0, row: 0 };
  let bestD = Infinity;
  for (let j = -1; j <= 1; j++)
    for (let i = -2; i <= 2; i++) {
      const col = (to % COLS) - (from % COLS) + i * COLS + j * SHIFT;
      const row = Math.floor(to / COLS) - Math.floor(from / COLS) + j * ROWS;
      const d = Math.hypot(col * CELL_W, row * CELL_H);
      if (d < bestD) {
        bestD = d;
        best = { col, row };
      }
    }
  return best;
}

function arrange(): Content[] {
  const cells: Content[] = [
    ...DRAFT_CATEGORIES.flatMap((_, c): Content[] => [
      { kind: 'category', index: c },
      ...galaxyProjects.flatMap((p, i): Content[] => (p.category === c ? [{ kind: 'project', index: i }] : [])),
    ]),
  ];
  while (cells.length < COLS * ROWS) cells.push({ kind: 'empty' });

  const distance = cells.map((_, a) =>
    cells.map((__, b) => {
      const w = wayTo(a, b);
      return Math.hypot(w.col * CELL_W, w.row * CELL_H);
    })
  );
  const cost = () => {
    const hub: number[] = [];
    cells.forEach((c, i) => {
      if (c.kind === 'category') hub[c.index] = i;
    });
    let sum = 0;
    cells.forEach((c, i) => {
      if (c.kind === 'project') sum += distance[i][hub[galaxyProjects[c.index].category]] ** 2;
    });
    // Categories keep some distance from each other, so their names stay easy to tell apart.
    for (let a = 0; a < hub.length; a++) for (let b = a + 1; b < hub.length; b++) sum += 3 / distance[hub[a]][hub[b]];
    return sum;
  };
  // Swap cells at random, keeping what helps and, early on, some of what does not.
  let current = cost();
  let best = current;
  let kept = [...cells];
  const steps = 9000;
  for (let s = 0; s < steps; s++) {
    const a = Math.floor(hash01(5, s, 1) * cells.length);
    const b = Math.floor(hash01(5, s, 2) * cells.length);
    if (a === b) continue;
    [cells[a], cells[b]] = [cells[b], cells[a]];
    const next = cost();
    const heat = 3 * (1 - s / steps) ** 2 + 0.01;
    if (next <= current || hash01(5, s, 3) < Math.exp((current - next) / heat)) {
      current = next;
      if (next < best) {
        best = next;
        kept = [...cells];
      }
    } else [cells[a], cells[b]] = [cells[b], cells[a]];
  }
  return kept;
}

const block = arrange();

export function contentAt({ col, row }: Cell): Content {
  const repeat = Math.floor(row / ROWS);
  return block[mod(row, ROWS) * COLS + mod(col - repeat * SHIFT, COLS)];
}

export const cellX = (col: number) => col * CELL_W;
export const cellY = (row: number) => -row * CELL_H;

/** The copy of a project or category closest to a point. */
export function nearestCell(kind: 'project' | 'category', index: number, x: number, y: number): Cell {
  const at = block.findIndex(c => c.kind === kind && c.index === index);
  const col = at % COLS;
  const row = Math.floor(at / COLS);
  const repeat = Math.round((-y / CELL_H - row) / ROWS);
  let best: Cell = { col, row };
  let bestD = Infinity;
  for (let j = repeat - 1; j <= repeat + 1; j++) {
    const base = col + j * SHIFT;
    const i = Math.round((x / CELL_W - base) / COLS);
    const cell = { col: base + i * COLS, row: row + j * ROWS };
    const d = Math.hypot(cellX(cell.col) - x, cellY(cell.row) - y);
    if (d < bestD) {
      bestD = d;
      best = cell;
    }
  }
  return best;
}

/** The project closest to a point, or with `any`, the closest cell that is not spare. */
export function nearestProjectCell(x: number, y: number, any = false): Cell {
  const c0 = Math.round(x / CELL_W);
  const r0 = Math.round(-y / CELL_H);
  let best: Cell = { col: c0, row: r0 };
  let bestD = Infinity;
  for (let row = r0 - 2; row <= r0 + 2; row++)
    for (let col = c0 - 2; col <= c0 + 2; col++) {
      const { kind } = contentAt({ col, row });
      if (any ? kind === 'empty' : kind !== 'project') continue;
      const d = Math.hypot(cellX(col) - x, cellY(row) - y);
      if (d < bestD) {
        bestD = d;
        best = { col, row };
      }
    }
  return best;
}

/** Each category's own cells, measured from the cell with its name. */
const clusters = DRAFT_CATEGORIES.map((_, c) => {
  const hub = block.findIndex(x => x.kind === 'category' && x.index === c);
  const ways = new Map<number, Cell>();
  block.forEach((x, at) => {
    if (x.kind === 'project' && galaxyProjects[x.index].category === c) ways.set(x.index, wayTo(hub, at));
  });
  const cols = [0, ...[...ways.values()].map(w => w.col)];
  const rows = [0, ...[...ways.values()].map(w => w.row)];
  const middle = (n: number[]) => (Math.min(...n) + Math.max(...n)) / 2;
  return { ways, col: middle(cols), row: middle(rows) };
});

export type Place = { x: number; y: number; category: number };

/** The category a cell belongs to, and the middle of that category's projects. */
export function categoryPlace(cell: Cell): Place | null {
  const content = contentAt(cell);
  if (content.kind === 'empty') return null;
  const category = content.kind === 'category' ? content.index : galaxyProjects[content.index].category;
  const cluster = clusters[category];
  const way = content.kind === 'project' ? cluster.ways.get(content.index)! : { col: 0, row: 0 };
  return {
    category,
    x: cellX(cell.col - way.col + cluster.col),
    y: cellY(cell.row - way.row + cluster.row),
  };
}
