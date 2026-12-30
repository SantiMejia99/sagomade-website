// Stiff bodies made of convex pieces, in a closed box. Small steps, contacts solved by pushes that never pull.
import type { Point, Shape } from './shapes';

export type Body = {
  char: string;
  shape: Shape;
  /** Height in pixels now, and where it is going. */
  size: number;
  to: number;
  x: number;
  y: number;
  turn: number;
  vx: number;
  vy: number;
  vt: number;
  colour: string;
};
export type Pull = { body: Body; dx: number; dy: number; x: number; y: number } | null;

type Contact = {
  a: Body;
  b: Body | null;
  x: number;
  y: number;
  nx: number;
  ny: number;
  deep: number;
  bounce: number;
  push: number;
  rub: number;
  mn: number;
  mt: number;
};

const STEPS = 5;
const ROUNDS = 5;
const SLOP = 0.4;

const mass = (b: Body) => b.shape.area * b.size ** 2;
const inertia = (b: Body) => b.shape.inertia * b.size ** 4;

function hit(b: Body, x: number, y: number, ix: number, iy: number) {
  b.vx += ix / mass(b);
  b.vy += iy / mass(b);
  b.vt += ((x - b.x) * iy - (y - b.y) * ix) / inertia(b);
}

const placed = (b: Body) => {
  const c = Math.cos(b.turn) * b.size;
  const s = Math.sin(b.turn) * b.size;
  return b.shape.pieces.map(p => p.map(q => ({ x: b.x + q.x * c - q.y * s, y: b.y + q.x * s + q.y * c })));
};

/** The side of `p` that `q` is furthest out from. Corners run so that (dy, -dx) points outwards. */
function widest(p: Point[], q: Point[]) {
  let most = -Infinity;
  let at = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (b.y - a.y) / long;
    const ny = -(b.x - a.x) / long;
    let low = Infinity;
    for (const c of q) low = Math.min(low, (c.x - a.x) * nx + (c.y - a.y) * ny);
    if (low > most) {
      most = low;
      at = i;
      if (most > 0) break;
    }
  }
  return { most, at };
}

function touch(
  p: Point[],
  q: Point[]
): { nx: number; ny: number; points: { x: number; y: number; deep: number }[] } | null {
  const one = widest(p, q);
  if (one.most > 0) return null;
  const two = widest(q, p);
  if (two.most > 0) return null;
  const flip = two.most > one.most + 0.05;
  const [ref, inc, at] = flip ? [q, p, two.at] : [p, q, one.at];
  const a = ref[at];
  const b = ref[(at + 1) % ref.length];
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const tx = (b.x - a.x) / long;
  const ty = (b.y - a.y) / long;
  const nx = ty;
  const ny = -tx;
  // The side of the other piece that faces this one most, cut to its length.
  let facing = Infinity;
  let side = 0;
  for (let i = 0; i < inc.length; i++) {
    const c = inc[i];
    const d = inc[(i + 1) % inc.length];
    const l = Math.hypot(d.x - c.x, d.y - c.y) || 1;
    const dot = ((d.y - c.y) * nx - (d.x - c.x) * ny) / l;
    if (dot < facing) {
      facing = dot;
      side = i;
    }
  }
  let ends = [inc[side], inc[(side + 1) % inc.length]];
  const cut = (list: Point[], from: Point, dx: number, dy: number) => {
    const out: Point[] = [];
    const [u, v] = list;
    if (!u || !v) return list;
    const du = (u.x - from.x) * dx + (u.y - from.y) * dy;
    const dv = (v.x - from.x) * dx + (v.y - from.y) * dy;
    if (du >= 0) out.push(u);
    if (dv >= 0) out.push(v);
    if (du * dv < 0) {
      const k = du / (du - dv);
      out.push({ x: u.x + (v.x - u.x) * k, y: u.y + (v.y - u.y) * k });
    }
    return out;
  };
  ends = cut(ends, a, tx, ty);
  ends = cut(ends, b, -tx, -ty);
  const points = ends
    .map(e => ({ x: e.x, y: e.y, deep: -((e.x - a.x) * nx + (e.y - a.y) * ny) }))
    .filter(e => e.deep > 0);
  // The normal always points from q to p.
  return points.length ? { nx: flip ? nx : -nx, ny: flip ? ny : -ny, points } : null;
}

export type Box = { w: number; h: number; gx: number; gy: number; drag: number };

export function run(bodies: Body[], box: Box, pull: Pull, seconds: number) {
  const dt = seconds / STEPS;
  for (const b of bodies) b.size += (b.to - b.size) * Math.min(1, seconds * 9);
  for (let step = 0; step < STEPS; step++) {
    for (const b of bodies) {
      b.vx += box.gx * dt;
      b.vy += box.gy * dt;
    }
    if (pull) {
      const { body: b, dx, dy } = pull;
      const c = Math.cos(b.turn);
      const s = Math.sin(b.turn);
      const px = b.x + dx * c - dy * s;
      const py = b.y + dx * s + dy * c;
      const m = mass(b) * 0.3;
      hit(
        b,
        px,
        py,
        ((pull.x - px) * 18 - (b.vx - b.vt * (py - b.y))) * m,
        ((pull.y - py) * 18 - (b.vy + b.vt * (px - b.x))) * m
      );
      b.vt *= 0.985;
    }

    const world = bodies.map(placed);
    const contacts: Contact[] = [];
    const add = (a: Body, b: Body | null, x: number, y: number, nx: number, ny: number, deep: number) => {
      const give = (dx: number, dy: number) => {
        const of = (l: Body) => 1 / mass(l) + ((x - l.x) * dy - (y - l.y) * dx) ** 2 / inertia(l);
        return of(a) + (b ? of(b) : 0);
      };
      contacts.push({ a, b, x, y, nx, ny, deep, bounce: 0, push: 0, rub: 0, mn: give(nx, ny), mt: give(-ny, nx) });
    };
    bodies.forEach((a, i) => {
      for (const piece of world[i])
        for (const p of piece) {
          if (p.y > box.h) add(a, null, p.x, box.h, 0, -1, p.y - box.h);
          if (p.y < 0) add(a, null, p.x, 0, 0, 1, -p.y);
          if (p.x < 0) add(a, null, 0, p.y, 1, 0, -p.x);
          if (p.x > box.w) add(a, null, box.w, p.y, -1, 0, p.x - box.w);
        }
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        const reach = (a.size * Math.hypot(1, a.shape.w) + b.size * Math.hypot(1, b.shape.w)) * 0.62;
        if (Math.abs(a.x - b.x) > reach || Math.abs(a.y - b.y) > reach) continue;
        for (const p of world[i])
          for (const q of world[j]) {
            const t = touch(p, q);
            t?.points.forEach(e => add(a, b, e.x, e.y, t.nx, t.ny, e.deep));
          }
      }
    });

    const speed = (c: Contact, dx: number, dy: number) => {
      const of = (l: Body) => (l.vx - l.vt * (c.y - l.y)) * dx + (l.vy + l.vt * (c.x - l.x)) * dy;
      return of(c.a) - (c.b ? of(c.b) : 0);
    };
    const send = (c: Contact, ix: number, iy: number) => {
      hit(c.a, c.x, c.y, ix, iy);
      if (c.b) hit(c.b, c.x, c.y, -ix, -iy);
    };
    for (const c of contacts) {
      const v = speed(c, c.nx, c.ny);
      c.bounce = v < -140 ? -v * 0.38 : 0;
    }
    for (let round = 0; round < ROUNDS; round++)
      for (const c of contacts) {
        const out = Math.min(260, Math.max(0, c.deep - SLOP) * 14);
        const push = Math.max(0, c.push + (Math.max(c.bounce, out) - speed(c, c.nx, c.ny)) / c.mn);
        const dn = push - c.push;
        c.push = push;
        send(c, c.nx * dn, c.ny * dn);
        const most = 0.5 * push;
        const rub = Math.max(-most, Math.min(most, c.rub - speed(c, -c.ny, c.nx) / c.mt));
        const dr = rub - c.rub;
        c.rub = rub;
        send(c, -c.ny * dr, c.nx * dr);
      }

    const held = new Set<Body>();
    for (const c of contacts) {
      held.add(c.a);
      if (c.b) held.add(c.b);
    }
    for (const b of bodies) {
      // What lies still stays still.
      if (held.has(b) && b !== pull?.body && Math.hypot(b.vx, b.vy) < 26 && Math.abs(b.vt) < 0.5) {
        b.vx *= 0.92;
        b.vy *= 0.92;
        b.vt *= 0.92;
      }
      const slow = 1 - box.drag * dt;
      const fast = Math.hypot(b.vx, b.vy);
      const cap = (fast > 2800 ? 2800 / fast : 1) * slow;
      b.vx *= cap;
      b.vy *= cap;
      b.vt = Math.max(-18, Math.min(18, b.vt * (1 - (box.drag + 0.5) * dt)));
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.vt * dt;
    }
  }
}

export const calm = (bodies: Body[]) =>
  bodies.every(b => Math.hypot(b.vx, b.vy) < 24 && Math.abs(b.vt) < 0.4 && Math.abs(b.size - b.to) < 0.5);

export function contains(b: Body, x: number, y: number) {
  return placed(b).some(p =>
    p.every((a, i) => {
      const c = p[(i + 1) % p.length];
      return (c.x - a.x) * (y - a.y) - (c.y - a.y) * (x - a.x) > -6 * Math.hypot(c.x - a.x, c.y - a.y);
    })
  );
}
