// What comes out of the words in the opening sentence. Every scene stands on its word: x = 0 is the middle of it, y = 0
// the top of its letters, and one unit is the size of the type.
import { FAMILY } from './shapes';

type Ctx = CanvasRenderingContext2D;
export type Letter = { y?: number; turn?: number; wide?: number };
export type Scene = {
  /** Half its width, so it stays inside the tile. */
  half: number;
  tall: number;
  draw: (ctx: Ctx, t: number, u: number) => void;
  /** What letter `i` of `n` does meanwhile. */
  letter: (i: number, n: number, t: number) => Letter;
};

const INK = '#fff';
const PAPER = '#191919';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
/** 0 to 1 with a little too much in between. */
const back = (k: number) => 1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2;
const smooth = (k: number) => k * k * (3 - 2 * k);
const come = (t: number, wait: number, took = 0.45) => back(clamp((t - wait) / took));
/** Counts up by one every `every` seconds, moving only in the first part of it. */
const stepped = (t: number, every: number, moving = 0.5) => {
  const n = Math.floor(t / every);
  return n + smooth(clamp((t - n * every) / (every * moving)));
};
/** The same odd numbers every time. */
const odd = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Fills what `path` draws: solid, striped, or as paper with an edge. */
function fill(ctx: Ctx, kind: 'solid' | 'striped' | 'paper', path: () => void) {
  ctx.beginPath();
  path();
  if (kind !== 'striped') {
    ctx.fillStyle = kind === 'solid' ? INK : PAPER;
    ctx.fill();
    if (kind === 'solid') return;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    return;
  }
  ctx.save();
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = INK;
  for (let y = -200; y < 200; y += 3.5) ctx.fillRect(-300, y, 600, 1.6);
  ctx.restore();
}
const box = (ctx: Ctx, kind: 'solid' | 'striped' | 'paper', x: number, y: number, w: number, h: number) =>
  fill(ctx, kind, () => ctx.rect(x, y, w, h));

/** Four quarters that keep turning into another mark. */
const brands: Scene = {
  half: 1.4,
  tall: 2.7,
  draw(ctx, t, u) {
    const c = u * 1.15;
    for (let i = 0; i < 4; i++) {
      const k = come(t, i * 0.07);
      const turn = Math.floor(odd(i) * 4) + stepped(Math.max(0, t - 0.6 - i * 0.12), 0.95) * (i % 2 ? -1 : 1);
      ctx.save();
      ctx.translate(((i % 2) - 0.5) * c, -0.35 * u - c * (i < 2 ? 1.5 : 0.5) * k);
      ctx.scale(k * 0.96, k * 0.96);
      ctx.rotate((turn * Math.PI) / 2);
      fill(ctx, i === 1 || i === 2 ? 'striped' : 'solid', () => {
        ctx.moveTo(-c / 2, -c / 2);
        ctx.arc(-c / 2, -c / 2, c, 0, Math.PI / 2);
        ctx.closePath();
      });
      ctx.restore();
    }
  },
  letter: (i, _, t) => ({ turn: Math.PI * 2 * smooth(clamp((t - i * 0.05) / 0.5)) }),
};

/** The word again, in the typeface he drew. */
const typefaces: Scene = {
  half: 4.1,
  tall: 1.9,
  draw(ctx, t, u) {
    const word = 'TYPEFACES';
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `${u * 1.05}px ${FAMILY}`;
    [...word].forEach((char, i) => {
      const k = come(t, i * 0.05, 0.5);
      const hop = Math.max(0, Math.sin(t * 4.2 - i * 0.55)) * 0.32;
      ctx.save();
      ctx.translate((i - (word.length - 1) / 2) * u * 0.88, -u * (0.4 + hop) * k);
      ctx.rotate((1 - k) * 1.6);
      ctx.scale(k, k);
      ctx.fillText(char, 0, 0);
      ctx.restore();
    });
  },
  letter: (i, _, t) => ({ y: 0.07 * Math.max(0, Math.sin(t * 4.2 - i * 0.55 + 0.7)) }),
};

/** An open spread. The pages keep turning. */
const magazines: Scene = {
  half: 1.7,
  tall: 2.5,
  draw(ctx, t, u) {
    const w = u * 1.4;
    const h = u * 1.85;
    const k = come(t, 0);
    const flip = stepped(Math.max(0, t - 0.35), 0.85, 0.75);
    const page = (n: number, side: 1 | -1) => {
      const m = u * 0.16;
      fill(ctx, 'paper', () => ctx.rect(0, 0, w * side, -h));
      const at = (x: number, y: number, pw: number, ph: number, kind: 'solid' | 'striped') =>
        box(ctx, kind, side > 0 ? x : -w + x, -h + y, pw, ph);
      if (n % 3 === 0) {
        at(m, m, w - m * 2, h * 0.5, 'solid');
        at(m, h * 0.68, w * 0.55, h * 0.2, 'striped');
      } else if (n % 3 === 1) {
        at(m, m, w - m * 2, h * 0.22, 'striped');
        at(w * 0.45, h * 0.4, w * 0.55 - m, h * 0.6 - m, 'solid');
      } else {
        at(m, m, w * 0.35, h - m * 2, 'solid');
        at(w * 0.55, m, w * 0.45 - m, h - m * 2, 'striped');
      }
    };
    const n = Math.floor(flip);
    const part = flip - n;
    ctx.translate(0, -0.35 * u);
    ctx.scale(k, k);
    page(n * 2, -1);
    page(n * 2 + 3, 1);
    if (part > 0) {
      const wide = Math.cos(part * Math.PI);
      ctx.save();
      ctx.transform(Math.abs(wide), -Math.sin(part * Math.PI) * 0.22 * Math.sign(wide), 0, 1, 0, 0);
      page(wide > 0 ? n * 2 + 1 : n * 2 + 2, wide > 0 ? 1 : -1);
      ctx.restore();
    }
  },
  letter: (i, n, t) => ({ wide: Math.cos(Math.PI * 2 * smooth(clamp((t - 0.05 * Math.abs(i - n / 2)) / 0.6))) }),
};

const HOP = 1.15;
/** A box that opens, and what is in it jumps. */
const packaging: Scene = {
  half: 1.9,
  tall: 3.1,
  draw(ctx, t, u) {
    const w = u * 1.9;
    const h = u * 1.05;
    const k = come(t, 0);
    const open = come(t, 0.25, 0.4);
    const part = (Math.max(0, t - 0.4) % HOP) / HOP;
    const high = t > 0.4 ? Math.sin(Math.PI * Math.min(1, part / 0.8)) : 0;
    ctx.translate(0, -0.3 * u);
    ctx.scale(k, k);
    // Behind the front of the box, so it comes out of it.
    const n = Math.floor(Math.max(0, t - 0.4) / HOP) % 3;
    const r = u * 0.42;
    ctx.save();
    ctx.translate(0, -h + r - high * u * 1.75);
    ctx.rotate(part * Math.PI);
    fill(ctx, n === 1 ? 'striped' : 'solid', () => {
      if (n === 0) ctx.arc(0, 0, r, 0, Math.PI * 2);
      else if (n === 1) ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
      else {
        ctx.moveTo(0, -r);
        ctx.lineTo(r, r * 0.8);
        ctx.lineTo(-r, r * 0.8);
      }
    });
    ctx.restore();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate((side * w) / 2, -h);
      ctx.rotate(side * open * 2.35);
      box(ctx, 'solid', side > 0 ? -w / 2 : 0, -2, w / 2, 4);
      ctx.restore();
    }
    box(ctx, 'solid', -w / 2, -h, w, h);
    ctx.fillStyle = PAPER;
    ctx.fillRect(-u * 0.2, -h, u * 0.4, h);
    box(ctx, 'striped', -u * 0.17, -h, u * 0.34, h);
  },
  letter: (_, __, t) => {
    // The word gives a little when the thing lands.
    const part = (Math.max(0, t - 0.4) % HOP) / HOP;
    return { y: t > 0.4 && part > 0.8 ? Math.sin((part - 0.8) * 5 * Math.PI) * 0.12 : 0 };
  },
};

/** A shelf. One after the other they are pulled out. */
const books: Scene = {
  half: 1.9,
  tall: 2.7,
  draw(ctx, t, u) {
    const spines = [0.42, 0.3, 0.52, 0.36, 0.28, 0.46, 0.4];
    const highs = [1.6, 1.35, 1.75, 1.5, 1.7, 1.3, 1.55];
    let x = (-spines.reduce((a, b) => a + b + 0.06, 0) / 2) * u;
    const turn = Math.max(0, t - 0.7) / 0.42;
    const out = Math.floor(turn) % spines.length;
    spines.forEach((wide, i) => {
      const k = come(t, i * 0.05);
      const w = wide * u;
      const h = highs[i] * u * k;
      const lift = t > 0.7 && i === out ? Math.sin((turn % 1) * Math.PI) * u * 0.55 : 0;
      ctx.save();
      ctx.translate(x, -0.35 * u - lift);
      if (h > 0) {
        box(ctx, i % 2 ? 'striped' : 'solid', 0, -h, w, h);
        ctx.fillStyle = PAPER;
        ctx.fillRect(0, -h * 0.82, w, 2);
        ctx.fillRect(0, -h * 0.74, w, 2);
      }
      ctx.restore();
      x += w + 0.06 * u;
    });
  },
  letter: (i, n, t) => ({
    y:
      t > 0.7
        ? -0.16 *
          Math.max(0, Math.sin(((t - 0.7) / 0.42 / 7) * n * Math.PI - i * Math.PI)) *
          (Math.floor(((t - 0.7) / 0.42 / 7) * n) % n === i ? 1 : 0)
        : 0,
  }),
};

const CLICK = 1.1;
/** A window that lays itself out again with every click. */
const webApps: Scene = {
  half: 2.2,
  tall: 3,
  draw(ctx, t, u) {
    const w = u * 3.7;
    const h = u * 2.35;
    const k = come(t, 0);
    ctx.translate(0, -0.35 * u);
    ctx.scale(k, k);
    fill(ctx, 'paper', () => ctx.roundRect(-w / 2, -h, w, h, u * 0.16));
    ctx.fillStyle = INK;
    ctx.fillRect(-w / 2, -h + u * 0.42, w, 1.5);
    for (let i = 0; i < 3; i++) ctx.fillRect(-w / 2 + u * (0.2 + i * 0.24), -h + u * 0.15, u * 0.13, u * 0.13);
    // Three blocks, in hundredths of the room they have.
    const plans = [
      [
        [0, 0, 30, 100],
        [35, 0, 65, 45],
        [35, 52, 65, 48],
      ],
      [
        [0, 0, 100, 40],
        [0, 48, 47, 52],
        [53, 48, 47, 52],
      ],
      [
        [0, 0, 47, 100],
        [53, 0, 47, 62],
        [53, 70, 47, 30],
      ],
    ];
    const s = stepped(Math.max(0, t - 0.55), CLICK, 0.4);
    const a = plans[Math.floor(s) % 3];
    const b = plans[(Math.floor(s) + 1) % 3];
    const m = s - Math.floor(s);
    const [rx, ry, rw, rh] = [-w / 2 + u * 0.2, -h + u * 0.62, w - u * 0.4, h - u * 0.82];
    a.forEach((from, i) => {
      const at = from.map((v, j) => (v + (b[i][j] - v) * m) / 100);
      box(ctx, i === 1 ? 'striped' : 'solid', rx + at[0] * rw, ry + at[1] * rh, at[2] * rw, at[3] * rh);
    });
    // The hand presses just as it changes.
    const near = clamp(1 - Math.abs((((t - 0.55) % CLICK) + CLICK) % CLICK) / 0.18);
    ctx.translate(Math.sin(t * 1.4) * u * 0.9 + u * 0.3, -h * 0.42 + Math.cos(t * 1.9) * u * 0.4);
    ctx.scale(u * (0.05 - near * 0.012), u * (0.05 - near * 0.012));
    ctx.beginPath();
    for (const [x, y] of [
      [0, 0],
      [0, 17],
      [4, 13],
      [7, 20],
      [10, 18.6],
      [7.2, 12],
      [12.5, 12],
    ])
      ctx.lineTo(x, y);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = PAPER;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fill();
  },
  letter: (_, __, t) => ({ y: 0.09 * clamp(1 - Math.abs((((t - 0.55) % CLICK) + CLICK) % CLICK) / 0.18) }),
};

/** How high column `i` stands now, 0 to 1. */
const level = (i: number, t: number) => {
  const s = stepped(t + 0.3, 0.75, 0.55);
  const n = Math.floor(s);
  const a = 0.25 + odd(i, n) * 0.75;
  return a + (0.25 + odd(i, n + 1) * 0.75 - a) * (s - n);
};
/** Columns of squares that grow out of the letters. */
const dashboards: Scene = {
  half: 2.7,
  tall: 2.8,
  draw(ctx, t, u) {
    const c = u * 0.46;
    for (let i = 0; i < 11; i++) {
      const high = level(i, t) * 5 * Math.min(1, come(t, i * 0.03));
      for (let y = 0; y < high; y++) {
        const size = c * 0.86 * Math.min(1, high - y);
        box(
          ctx,
          y >= 3 ? 'striped' : 'solid',
          (i - 5) * c - size / 2,
          -0.35 * u - (y + 0.5) * c - size / 2,
          size,
          size
        );
      }
    }
  },
  letter: (i, _, t) => ({ y: -0.16 * level(i, t) * clamp(t / 0.3) }),
};

const PASS = 0.62;
/** One plans, one builds, one reviews. They hand the work on. */
const agents: Scene = {
  half: 2.5,
  tall: 2.7,
  draw(ctx, t, u) {
    const c = u * 0.92;
    const place = (i: number) => (i - 1) * u * 1.6;
    const order = [0, 1, 2, 1];
    const s = Math.max(0, t - 0.5) / PASS;
    const from = order[Math.floor(s) % 4];
    const to = order[(Math.floor(s) + 1) % 4];
    const part = s % 1;
    for (let i = 0; i < 3; i++) {
      const k = come(t, i * 0.09);
      // Down when it catches, up when it throws.
      const give = (i === from && part < 0.3 ? Math.sin((part / 0.3) * Math.PI) : 0) * 0.16;
      const [w, h] = [c * (1 + give), c * (1 - give)];
      ctx.save();
      ctx.translate(place(i), -0.35 * u);
      ctx.scale(k, k);
      fill(ctx, i === 1 ? 'striped' : 'solid', () => ctx.rect(-w / 2, -h, w, h));
      // They look at the work, and blink now and then.
      const look = clamp((place(from) + (place(to) - place(from)) * part - place(i)) / u / 2 + 0.5) - 0.5;
      const shut = (t * 0.7 + i * 0.37) % 1 > 0.94;
      for (const side of [-1, 1]) {
        const x = side * w * 0.2 + look * w * 0.3;
        ctx.fillStyle = PAPER;
        ctx.fillRect(x - u * 0.11, -h * 0.72, u * 0.22, u * 0.3);
        ctx.fillStyle = INK;
        if (i === 1)
          ctx.fillRect(x - u * 0.05, -h * 0.72 + (shut ? u * 0.13 : u * 0.06), u * 0.1, shut ? 1.5 : u * 0.18);
        else if (shut) ctx.fillRect(x - u * 0.11, -h * 0.72, u * 0.22, u * 0.24);
      }
      ctx.restore();
    }
    if (t < 0.4) return;
    ctx.translate(
      place(from) + (place(to) - place(from)) * part,
      -0.35 * u - c - u * 0.24 - Math.sin(part * Math.PI) * u * 0.85
    );
    ctx.rotate(part * Math.PI * (to > from ? 1 : -1));
    box(ctx, 'solid', -u * 0.17, -u * 0.17, u * 0.34, u * 0.34);
  },
  letter: (i, n, t) => ({ y: -0.2 * Math.max(0, Math.sin((t / PASS) * Math.PI - (i / n) * Math.PI * 2)) }),
};

/** A cube that turns, one side solid, one striped, one paper. */
const sites: Scene = {
  half: 1.6,
  tall: 3.1,
  draw(ctx, t, u) {
    const r = u * 0.82 * come(t, 0, 0.55);
    const [a, b] = [t * 1.5 + 0.6, 0.55 + Math.sin(t * 0.8) * 0.25];
    const see = ([x, y, z]: number[]) => {
      const [x1, z1] = [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
      const [y1, z2] = [y * Math.cos(b) - z1 * Math.sin(b), y * Math.sin(b) + z1 * Math.cos(b)];
      const far = 4.4 / (4.4 + z2);
      return [x1 * far * r, y1 * far * r];
    };
    ctx.translate(0, -1.72 * u);
    for (let axis = 0; axis < 3; axis++)
      for (const side of [-1, 1]) {
        const corners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, q]) => {
          const v = [0, 0, 0];
          v[axis] = side;
          v[(axis + 1) % 3] = p * side;
          v[(axis + 2) % 3] = q;
          return see(v);
        });
        const [p, q, s] = corners;
        // Seen from behind.
        if ((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0) continue;
        const path = () => {
          corners.forEach(([x, y]) => ctx.lineTo(x, y));
          ctx.closePath();
        };
        fill(ctx, (['striped', 'solid', 'paper'] as const)[axis], path);
        ctx.strokeStyle = axis === 1 ? PAPER : INK;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
  },
  // Round once, then easy to read for a while.
  letter: (i, _, t) => ({ wide: Math.cos(Math.PI * 2 * smooth(clamp((Math.max(0, t - i * 0.06) % 2.6) / 0.8))) }),
};

export const scenes = { brands, typefaces, magazines, packaging, books, webApps, dashboards, agents, sites };
