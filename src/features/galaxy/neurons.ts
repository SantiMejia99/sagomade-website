import { hash01 } from '@/components/playground/void-config';
import { galaxyProjects } from './categories';
import { block, CELL_H, CELL_W, cellX, cellY, CLIP_ASPECT, COLS, contentAt, wayTo } from './layout';

/**
 * The neurons of one block of the grid, as tapered ribbons. A category is a cell body with branches (dendrites) filling
 * its own cell, and one long branch (axon) to each of its projects. Axons are routed through the gaps between projects,
 * so they never cross the work, and end in a small fork at the project's edge.
 *
 * Per vertex: x, y | direction x, y | side | half width | distance along | length | phase | category | strength | strength uncut
 */
export const NEURON_STRIDE = 12;

type P = [number, number];
type Style = { phase: number; category: number; strength: number };

/** Where a category's cell body sits in its cell, and where its name goes. */
export const BODY_Y = 0.1;
export const NAME_Y = -0.43;

/** 1 in the gaps, falling to 0 inside a project's picture. */
function clear(x: number, y: number) {
  const col = Math.round(x / CELL_W);
  const row = Math.round(-y / CELL_H);
  if (contentAt({ col, row }).kind !== 'project') return 1;
  const inside = Math.min(CLIP_ASPECT / 2 - Math.abs(x - cellX(col)), 0.5 - Math.abs(y - cellY(row)));
  const t = Math.min(1, Math.max(0, (0.09 - inside) / 0.09));
  return t * t * (3 - 2 * t);
}

export function buildNeurons(): { data: Float32Array; index: Uint32Array } {
  const data: number[] = [];
  const index: number[] = [];
  let seed = 0;
  const rnd = () => hash01(29, ++seed);
  const spread = (n: number) => (rnd() - 0.5) * 2 * n;

  const ribbon = (points: P[], width: (t: number) => number, style: Style, from = 0, length?: number) => {
    const along = [from];
    for (let i = 1; i < points.length; i++)
      along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const total = length ?? along[along.length - 1];
    const first = data.length / NEURON_STRIDE;
    points.forEach(([x, y], i) => {
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(points.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = width(i / (points.length - 1));
      const strength = style.strength * clear(x, y);
      for (const side of [-1, 1])
        data.push(x, y, (b[0] - a[0]) / l, (b[1] - a[1]) / l, side, w, along[i], total, style.phase, style.category, strength, style.strength); // prettier-ignore
      if (i) {
        const v = first + i * 2;
        index.push(v - 2, v - 1, v, v, v - 1, v + 1);
      }
    });
  };

  /** A smooth curve through the points. */
  const smooth = (pts: P[], per = 9): P[] => {
    const out: P[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      for (let k = 0; k < per; k++) {
        const t = k / per;
        const f = (a: number, b: number, c: number, d: number) =>
          0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  };

  /** A branch that wanders, thins out and splits. */
  const grow = (
    x: number,
    y: number,
    angle: number,
    length: number,
    width: number,
    depth: number,
    style: Style,
    from = 0
  ) => {
    // prettier-ignore
    const steps = 9;
    const pts: P[] = [[x, y]];
    let a = angle;
    let bend = spread(0.12);
    for (let i = 0; i < steps; i++) {
      bend += spread(0.13);
      a += bend;
      const [px, py] = pts[pts.length - 1];
      pts.push([px + (Math.cos(a) * length) / steps, py + (Math.sin(a) * length) / steps]);
    }
    const tip = depth ? 0.5 : 0.12;
    ribbon(smooth(pts, 2), t => width * (1 - (1 - tip) * t), style, from, from + length * (depth + 1));
    if (!depth) return;
    const [ex, ey] = pts[pts.length - 1];
    const fork = 0.35 + rnd() * 0.35;
    grow(ex, ey, a + fork, length * (0.6 + rnd() * 0.3), width * 0.5, depth - 1, style, from + length);
    grow(ex, ey, a - fork, length * (0.6 + rnd() * 0.3), width * 0.5, depth - 1, style, from + length);
    if (rnd() < 0.6) {
      const [mx, my] = pts[4];
      grow(mx, my, a + (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 0.4), length * 0.45, width * 0.35, 0, style, from);
    }
  };

  const blob = (x: number, y: number, r: number, wobble: number, style: Style) => {
    const n = 22;
    const tilt = rnd() * Math.PI;
    const phase = rnd() * 6;
    const pts = Array.from({ length: n + 1 }, (_, i): P => {
      const s = (i / n) * 2 - 1;
      return [x + Math.cos(tilt) * s * r, y + Math.sin(tilt) * s * r];
    });
    ribbon(pts, t => r * Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)) * (1 + wobble * Math.sin(t * 9 + phase)), style);
  };

  /**
   * Way through the gaps from a category's cell to the edge of a project's. Works on a lattice twice as fine as the
   * grid, where cells sit on even points and gaps on odd ones; uneven costs spread the axons over different gaps.
   */
  const route = (from: { col: number; row: number }, to: { col: number; row: number }): P[] => {
    const lo = { u: 2 * Math.min(from.col, to.col) - 1, v: 2 * Math.min(from.row, to.row) - 1 };
    const w = 2 * Math.abs(from.col - to.col) + 3;
    const h = 2 * Math.abs(from.row - to.row) + 3;
    const salt = ++seed;
    const cost = new Float64Array(w * h).fill(Infinity);
    const back = new Int32Array(w * h).fill(-1);
    const open = new Set<number>();
    const next = (node: number, d: number, parent: number) => {
      if (d < cost[node]) {
        cost[node] = d;
        back[node] = parent;
        open.add(node);
      }
    };
    const around = (cell: { col: number; row: number }) =>
      [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (2 * cell.row + b - lo.v) * w + (2 * cell.col + a - lo.u)); // prettier-ignore
    for (const node of around(from)) next(node, 0, -1);
    const ends = new Set(around(to));
    let end = -1;
    while (open.size) {
      let node = -1;
      for (const o of open) if (node < 0 || cost[o] < cost[node]) node = o;
      open.delete(node);
      if (ends.has(node)) {
        end = node;
        break;
      }
      const u = node % w;
      const v = Math.floor(node / w);
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        // prettier-ignore
        const x = u + a;
        const y = v + b;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        if ((x + lo.u) % 2 === 0 && (y + lo.v) % 2 === 0) continue; // a cell, not a gap
        next(y * w + x, cost[node] + 1 + hash01(31, salt, x, y) * 0.5, node);
      }
    }
    const path: P[] = [];
    for (let node = end; node >= 0; node = back[node])
      path.unshift([(((node % w) + lo.u) * CELL_W) / 2, (-(Math.floor(node / w) + lo.v) * CELL_H) / 2]);
    return path;
  };

  block.forEach((content, at) => {
    const cell = { col: at % COLS, row: Math.floor(at / COLS) };
    const x = cellX(cell.col);
    const y = cellY(cell.row) + BODY_Y;
    if (content.kind === 'project') return;
    if (content.kind === 'empty') {
      // A spare cell: a small resting neuron, waiting for the next project.
      const style = { phase: rnd(), category: -1, strength: 0.5 };
      blob(x, y - BODY_Y, 0.05, 0.1, style);
      for (let i = 0; i < 5; i++) grow(x, y - BODY_Y, (i / 5) * Math.PI * 2 + spread(0.4), 0.15, 0.01, 1, style);
      return;
    }

    const category = content.index;
    const body = { phase: rnd(), category, strength: 1.25 };
    // Branches all around, except straight down where the name is.
    const count = 9;
    for (let i = 0; i < count; i++) {
      const angle = -0.32 * Math.PI + (i / (count - 1)) * 1.64 * Math.PI + spread(0.12);
      const wide = 0.75 + 0.25 * Math.abs(Math.cos(angle));
      grow(x + Math.cos(angle) * 0.06, y + Math.sin(angle) * 0.06, angle, (0.15 + rnd() * 0.06) * wide, 0.021, 2, { phase: rnd(), category, strength: 0.85 }); // prettier-ignore
    }
    blob(x, y, 0.125, 0.1, body);
    blob(x + 0.01, y + 0.01, 0.045, 0.05, { ...body, strength: 2.4 });

    galaxyProjects.forEach((project, p) => {
      if (project.category !== category) return;
      const way = wayTo(
        at,
        block.findIndex(c => c.kind === 'project' && c.index === p)
      );
      const target = { col: cell.col + way.col, row: cell.row + way.row };
      const gaps = route(cell, target);
      const lane = spread(0.055);
      const inner = gaps.map(([gx, gy]): P => [gx + lane + spread(0.03), gy + lane + spread(0.03)]);
      const [lx, ly] = gaps[gaps.length - 1];
      const tx = cellX(target.col);
      const ty = cellY(target.row);
      // The last step turns from the gap toward the project.
      const sideways = Math.abs(lx - tx) > CELL_W * 0.4;
      const tip: P = sideways
        ? [tx + Math.sign(lx - tx) * (CLIP_ASPECT / 2 - 0.02), ly + spread(0.1)]
        : [lx + spread(0.12), ty + Math.sign(ly - ty) * 0.48];
      const line = smooth([[x, y], ...inner, tip], 12);
      const style = { phase: rnd(), category, strength: 1 };
      let length = 0;
      for (let i = 1; i < line.length; i++) length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); // prettier-ignore
      ribbon(line, t => 0.02 - 0.012 * t, style);

      // Fine side branches along the way.
      for (let i = 14; i < line.length - 4; i += 4 + Math.floor(rnd() * 5)) {
        const [ax, ay] = line[i];
        const angle =
          Math.atan2(line[i + 1][1] - ay, line[i + 1][0] - ax) + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.6);
        grow(ax, ay, angle, 0.06 + rnd() * 0.09, 0.006, rnd() < 0.4 ? 1 : 0, { ...style, strength: 0.7 });
      }
      // Where it meets the project: a small fork with a bead on each end.
      const heading = Math.atan2(tip[1] - line[line.length - 6][1], tip[0] - line[line.length - 6][0]);
      for (const turn of [-0.7, 0, 0.7]) {
        const reach = 0.055 + rnd() * 0.03;
        const bx = tip[0] - Math.cos(heading) * 0.04 + Math.cos(heading + turn) * reach;
        const by = tip[1] - Math.sin(heading) * 0.04 + Math.sin(heading + turn) * reach;
        ribbon([[tip[0] - Math.cos(heading) * 0.04, tip[1] - Math.sin(heading) * 0.04], [bx, by]], () => 0.006, style, length, length); // prettier-ignore
        blob(bx, by, 0.014, 0, { ...style, strength: 1.7 });
      }
    });
  });

  return { data: new Float32Array(data), index: new Uint32Array(index) };
}
