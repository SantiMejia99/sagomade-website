// What the letters are made of. The typeface is built from quarters and halves, so a letter is a few convex pieces: each
// is traced from the drawn letter itself, stripes and all.
export const FAMILY = "'Espacio Ideal'";
export type Point = { x: number; y: number };
export type Shape = {
  /** Around the centre of mass, for a letter one unit tall. */
  pieces: Point[][];
  area: number;
  inertia: number;
  /** Where to draw the letter from, in the same units. */
  draw: Point;
  w: number;
};

const TALL = 96;
/** Stripes are closer together than this. */
const GAP = 9;

const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

export function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

export const areaOf = (p: Point[]) =>
  p.reduce((sum, a, i) => sum + a.x * p[(i + 1) % p.length].y - a.y * p[(i + 1) % p.length].x, 0) / 2;

/** Drops the corners that matter least. */
function simpler(p: Point[], most: number) {
  const out = [...p];
  while (out.length > 3) {
    let least = Infinity;
    let at = 0;
    out.forEach((b, i) => {
      const size = Math.abs(cross(out[(i + out.length - 1) % out.length], b, out[(i + 1) % out.length]));
      if (size < least) {
        least = size;
        at = i;
      }
    });
    if (out.length <= most && least > 6) break;
    out.splice(at, 1);
  }
  return out;
}

const known = new Map<string, Shape>();

export function shapeOf(char: string): Shape {
  const had = known.get(char);
  if (had) return had;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TALL * 2;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.font = `100px ${FAMILY}`;
  const m = ctx.measureText(char);
  const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 60;
  const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 100;
  const k = TALL / inkH;
  const w = Math.min(TALL * 2, Math.ceil(inkW * k));
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.fillText(char, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  const data = ctx.getImageData(0, 0, TALL * 2, TALL).data;
  const ink: boolean[][] = Array.from({ length: w }, (_, x) =>
    Array.from({ length: TALL }, (_, y) => data[(y * TALL * 2 + x) * 4 + 3] > 110)
  );
  for (const column of ink) {
    let last = -99;
    column.forEach((on, y) => {
      if (!on) return;
      if (y - last > 1 && y - last <= GAP) column.fill(true, last, y);
      last = y;
    });
  }

  let pieces: Point[][] = [];
  for (const [x0, x1] of [
    [0, w / 2],
    [w / 2, w],
  ])
    for (const [y0, y1] of [
      [0, TALL / 2],
      [TALL / 2, TALL],
    ]) {
      const points: Point[] = [];
      for (let y = Math.floor(y0); y < y1; y++) {
        let from = -1;
        let to = -1;
        for (let x = Math.floor(x0); x < x1; x++)
          if (ink[x]?.[y]) {
            if (from < 0) from = x;
            to = x + 1;
          }
        if (from >= 0) points.push({ x: from, y }, { x: to, y }, { x: from, y: y + 1 }, { x: to, y: y + 1 });
      }
      const piece = hull(points);
      if (piece.length > 2 && areaOf(piece) > 60) pieces.push(piece);
    }
  // Pieces that make one convex shape together become one: an O is a disc, not four quarters.
  for (let joined = true; joined; ) {
    joined = false;
    outer: for (let i = 0; i < pieces.length; i++)
      for (let j = i + 1; j < pieces.length; j++) {
        const both = hull([...pieces[i], ...pieces[j]]);
        if (areaOf(both) > (areaOf(pieces[i]) + areaOf(pieces[j])) * 1.07) continue;
        pieces = [...pieces.filter((_, n) => n !== i && n !== j), both];
        joined = true;
        break outer;
      }
  }
  pieces = pieces.map(p => simpler(p, 14));

  let area = 0;
  const centre = { x: 0, y: 0 };
  for (const p of pieces)
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      const part = (a.x * b.y - a.y * b.x) / 2;
      area += part;
      centre.x += ((a.x + b.x) / 3) * part;
      centre.y += ((a.y + b.y) / 3) * part;
    });
  centre.x /= area;
  centre.y /= area;
  pieces = pieces.map(p => p.map(q => ({ x: (q.x - centre.x) / TALL, y: (q.y - centre.y) / TALL })));
  let inertia = 0;
  for (const p of pieces)
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      inertia +=
        ((a.x * b.y - a.y * b.x) * (a.x * a.x + a.x * b.x + b.x * b.x + a.y * a.y + a.y * b.y + b.y * b.y)) / 12;
    });
  const shape = {
    pieces,
    area: area / TALL ** 2,
    inertia,
    draw: {
      x: m.actualBoundingBoxLeft / inkH - centre.x / TALL,
      y: m.actualBoundingBoxAscent / inkH - centre.y / TALL,
    },
    w: w / TALL,
  };
  known.set(char, shape);
  return shape;
}
