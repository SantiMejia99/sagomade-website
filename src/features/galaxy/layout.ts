import { hash01 } from '@/components/playground/void-config';
import { DRAFT_CATEGORIES, galaxyProjects } from './categories';

/**
 * Where everything sits. Nothing is placed by hand: categories push each other apart on a plane, projects do the same
 * inside their category, and the dust folds around them like the surface of a brain. More projects or categories make
 * a bigger map. The same data always gives the same map. A project is 1 unit tall.
 */
export const CLIP_ASPECT = 480 / 376;

export type Vec3 = { x: number; y: number; z: number };
export type ProjectNode = Vec3 & { index: number };
export type CategoryNode = Vec3 & { rx: number; ry: number; projects: number[] };
export type Layout = {
  projects: ProjectNode[];
  categories: CategoryNode[];
  /** Half size of the whole map. */
  halfW: number;
  halfH: number;
};

type Body = { x: number; y: number; rx: number; ry: number };

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Pull bodies to the middle and push overlapping ones apart until they settle. */
function pack(bodies: Body[], stretch: number, gap: number) {
  bodies.forEach((b, i) => {
    const r = Math.sqrt(i) * 1.2;
    b.x = Math.cos(i * GOLDEN + 0.5) * r * stretch;
    b.y = Math.sin(i * GOLDEN + 0.5) * r;
  });
  const steps = 500;
  for (let s = 0; s < steps; s++) {
    const pull = 0.02 * (1 - s / steps);
    for (const b of bodies) {
      b.x -= (b.x * pull) / stretch;
      b.y -= b.y * pull * stretch;
    }
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        // Distance measured in units of the two ellipses: below 1 they overlap.
        const w = a.rx + b.rx + gap;
        const h = a.ry + b.ry + gap;
        const dx = b.x - a.x || 0.01;
        const dy = b.y - a.y;
        const d = Math.hypot(dx / w, dy / h);
        if (d >= 1) continue;
        const push = ((1 - d) * 0.5) / (d || 0.01);
        a.x -= dx * push * 0.5;
        a.y -= dy * push * 0.5;
        b.x += dx * push * 0.5;
        b.y += dy * push * 0.5;
      }
  }
  // Centre the result.
  const minX = Math.min(...bodies.map(b => b.x - b.rx));
  const maxX = Math.max(...bodies.map(b => b.x + b.rx));
  const minY = Math.min(...bodies.map(b => b.y - b.ry));
  const maxY = Math.max(...bodies.map(b => b.y + b.ry));
  for (const b of bodies) {
    b.x -= (minX + maxX) / 2;
    b.y -= (minY + maxY) / 2;
  }
  return { halfW: (maxX - minX) / 2, halfH: (maxY - minY) / 2 };
}

export function buildLayout(portrait: boolean): Layout {
  const stretch = portrait ? 0.62 : 1.7;
  const projects: ProjectNode[] = galaxyProjects.map((_, index) => ({ index, x: 0, y: 0, z: 0 }));

  const clusters = DRAFT_CATEGORIES.map((_, c) => {
    const members = galaxyProjects.flatMap((p, i) => (p.category === c ? [i] : []));
    const bodies: Body[] = members.map(() => ({ x: 0, y: 0, rx: 0.62, ry: 0.56 }));
    const size = bodies.length ? pack(bodies, portrait ? 0.7 : 1.45, 0.1) : { halfW: 0.5, halfH: 0.5 };
    return { members, bodies, size, body: { x: 0, y: 0, rx: size.halfW + 0.2, ry: size.halfH + 0.32 } as Body };
  });
  const { halfW, halfH } = pack(
    clusters.map(c => c.body),
    stretch,
    0.12
  );

  const categories = clusters.map((cluster, c): CategoryNode => {
    // Categories float at slightly different heights, and projects at different heights around them: that is the depth
    // you see when you look around.
    const z = (hash01(7, c) - 0.5) * 1.1;
    cluster.members.forEach((index, k) => {
      const node = projects[index];
      node.x = cluster.body.x + cluster.bodies[k].x;
      node.y = cluster.body.y + cluster.bodies[k].y;
      node.z = z + (cluster.members.length > 1 ? (hash01(3, c, k) - 0.5) * 0.9 : 0);
    });
    return {
      x: cluster.body.x,
      y: cluster.body.y,
      z,
      rx: cluster.size.halfW,
      ry: cluster.size.halfH,
      projects: cluster.members,
    };
  });

  return { projects, categories, halfW, halfH };
}

/* ── Dust ─────────────────────────────────────────────────────────────────── */

function valueNoise(x: number, y: number, seed: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n = (a: number, b: number) => hash01(seed, ix + a, iy + b);
  return (n(0, 0) * (1 - sx) + n(1, 0) * sx) * (1 - sy) + (n(0, 1) * (1 - sx) + n(1, 1) * sx) * sy;
}

/** x, y, z, size, brightness, phase per particle. */
export const DUST_STRIDE = 6;

export function buildDust(layout: Layout, count: number): { data: Float32Array; split: number } {
  const data = new Float32Array(count * DUST_STRIDE);
  const a = layout.halfW * 1.22;
  const b = layout.halfH * 1.3;
  const long = Math.max(a, b);
  const landscape = a >= b;
  let seed = 1;
  const rnd = () => hash01(91, seed++);
  let n = 0;
  const put = (x: number, y: number, z: number, size: number, bright: number) => {
    data.set([x, y, z, size, bright, rnd() * Math.PI * 2], n * DUST_STRIDE);
    n++;
  };

  // The folds: two halves with a winding gap between them, covered in ridges that follow the zero lines of a noise
  // field, the way the folds of a brain do.
  const folds = Math.floor(count * 0.78);
  while (n < folds) {
    const u = rnd() * 2 - 1;
    const v = rnd() * 2 - 1;
    const r = Math.hypot(u, v);
    if (r > 1) continue;
    const x = u * a;
    const y = v * b;
    const along = landscape ? x : y;
    const across = landscape ? y : x;
    const gap = Math.abs(across - Math.sin(along * 0.7) * 0.22);
    if (gap < 0.16) continue;
    const warp = valueNoise(x * 0.5, y * 0.5, 5) * 2.2;
    const field = valueNoise(x * 0.95 + warp, y * 0.95 - warp, 17);
    // Three contour lines of the field give parallel, winding folds.
    const ridge = Math.min(Math.abs(field - 0.3), Math.abs(field - 0.5), Math.abs(field - 0.7));
    const keep = ridge < 0.022 ? 1 : ridge < 0.05 ? 0.22 : 0.03;
    if (rnd() > keep * (1 - r ** 8 * 0.6)) continue;
    const dome = (0.35 - r * r) * long * 0.16;
    put(x, y, dome + (0.05 - ridge) * 5 - 0.6 + (rnd() - 0.5) * 0.12, 0.6 + rnd() * 0.9, 0.3 + rnd() * 0.55);
  }
  // Deep background: sparse, far below, so it slides slowly when you look around.
  const back = Math.floor(count * 0.96);
  while (n < back) {
    const angle = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * long * 3.4;
    put(Math.cos(angle) * r, Math.sin(angle) * r, -2.5 - rnd() * 9, 0.8 + rnd() * 1.3, 0.15 + rnd() * 0.4);
  }
  // A few specks above everything, drawn over the projects: they rush past when you travel in.
  while (n < count) {
    put((rnd() * 2 - 1) * a * 1.2, (rnd() * 2 - 1) * b * 1.2, 1.1 + rnd() * 5, 0.5 + rnd() * 0.6, 0.25 + rnd() * 0.4);
  }
  return { data, split: back };
}

/* ── Synapses ─────────────────────────────────────────────────────────────── */

const SEGMENTS = 28;

/** Curved line segments: x, y, z, position along the line (0 to 1), phase, strength. */
export const LINK_STRIDE = 6;

export function buildLinks(layout: Layout): Float32Array {
  const out: number[] = [];
  const link = (from: Vec3, to: Vec3, seed: number, strength: number) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const bend = (hash01(41, seed) - 0.5) * 0.7;
    const cx = (from.x + to.x) / 2 - dy * bend;
    const cy = (from.y + to.y) / 2 + dx * bend;
    const cz = (from.z + to.z) / 2 - 0.35;
    const phase = hash01(43, seed);
    const point = (t: number) => {
      const s = 1 - t;
      out.push(
        s * s * from.x + 2 * s * t * cx + t * t * to.x,
        s * s * from.y + 2 * s * t * cy + t * t * to.y,
        s * s * from.z + 2 * s * t * cz + t * t * to.z,
        t,
        phase,
        strength
      );
    };
    for (let i = 0; i < SEGMENTS; i++) {
      point(i / SEGMENTS);
      point((i + 1) / SEGMENTS);
    }
  };

  let seed = 1;
  // Inside a category: each project to the next, closing the loop from three up.
  for (const c of layout.categories) {
    const n = c.projects.length;
    for (let i = 0; i < (n > 2 ? n : n - 1); i++)
      link(layout.projects[c.projects[i]], layout.projects[c.projects[(i + 1) % n]], seed++, 1);
  }
  // Between categories: each to its two nearest, from the closest pair of projects.
  const done = new Set<string>();
  layout.categories.forEach((c, i) => {
    if (!c.projects.length) return;
    const near = layout.categories
      .map((o, j) => ({ j, d: Math.hypot(o.x - c.x, o.y - c.y) }))
      .filter(o => o.j !== i && layout.categories[o.j].projects.length)
      .sort((p, q) => p.d - q.d)
      .slice(0, 2);
    for (const { j } of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (done.has(key)) continue;
      done.add(key);
      let best: [number, number] = [c.projects[0], layout.categories[j].projects[0]];
      let bestD = Infinity;
      for (const p of c.projects)
        for (const q of layout.categories[j].projects) {
          const d = Math.hypot(
            layout.projects[p].x - layout.projects[q].x,
            layout.projects[p].y - layout.projects[q].y
          );
          if (d < bestD) {
            bestD = d;
            best = [p, q];
          }
        }
      link(layout.projects[best[0]], layout.projects[best[1]], seed++, 0.6);
    }
  });
  return new Float32Array(out);
}
