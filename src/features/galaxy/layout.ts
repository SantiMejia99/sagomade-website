import { GALAXY } from './config';
import { galaxyProjects } from './projects';

/**
 * The infinite grid: every cell holds a project, in all directions, forever. Each row runs through all the projects in
 * order and starts a few further along than the row above, so copies of the same project stay as far apart as they can.
 * Works for any number of projects. A project is 1 unit tall.
 */
export const CLIP_ASPECT = 480 / 376;
export const CELL_W = CLIP_ASPECT + GALAXY.gap.x;
export const CELL_H = 1 + GALAXY.gap.y;

export type Cell = { col: number; row: number };

const COUNT = galaxyProjects.length;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** How many projects further along each row starts: the number that keeps copies furthest apart. */
const STEP = (() => {
  let best = 0;
  let bestD = 0;
  for (let step = 0; step < COUNT; step++) {
    let nearest = COUNT * CELL_W;
    for (let row = 1; row <= COUNT; row++) {
      const along = mod(row * step, COUNT);
      nearest = Math.min(nearest, Math.hypot(Math.min(along, COUNT - along) * CELL_W, row * CELL_H));
    }
    if (nearest > bestD) {
      bestD = nearest;
      best = step;
    }
  }
  return best;
})();

export const cellX = (col: number) => col * CELL_W;
export const cellY = (row: number) => -row * CELL_H;

/** Index of the project in a cell. */
export const projectAt = ({ col, row }: Cell) => mod(col + row * STEP, COUNT);

export const nearestCell = (x: number, y: number): Cell => ({
  col: Math.round(x / CELL_W),
  row: Math.round(-y / CELL_H),
});

/** The copy of a project closest to a point. */
export function nearestCopy(index: number, x: number, y: number): Cell {
  const from = nearestCell(x, y);
  let best = from;
  let bestD = Infinity;
  for (let row = from.row - 4; row <= from.row + 4; row++) {
    const first = index - row * STEP;
    const col = first + Math.round((x / CELL_W - first) / COUNT) * COUNT;
    const d = Math.hypot(cellX(col) - x, cellY(row) - y);
    if (d < bestD) {
      bestD = d;
      best = { col, row };
    }
  }
  return best;
}
