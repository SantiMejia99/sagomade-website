/** Height of the drawing: the bar in use, its curves and some to spare. */
export const STRIP = 80;

type Corner = [x: number, y: number];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** The outline's outer sides run this far off screen, so only the parts around the logo and dock are ever seen. */
const OUTSIDE = 1;

/**
 * Outline of the page as the logo and dock leave it: the screen less their two corners, each `depth` tall. The logo's part
 * ends at `logoTo` and the dock's starts at `dockFrom`. Both flow out of the screen's edges in a curve. When they come close
 * the strip between them sinks gradually, so the line never jumps.
 */
export function pagePath(width: number, logoTo: number, dockFrom: number, depth: number, radius: number): string {
  const left = -OUTSIDE;
  const right = width + OUTSIDE;
  const bottom = 2 * STRIP; // far enough that its rounded corners stay out of the drawing
  const from = Math.max(dockFrom, logoTo);
  const top = -OUTSIDE + (depth + OUTSIDE) * clamp01(1 - (from - logoTo - 2 * radius) / 64);
  return rounded(
    [
      [left, bottom],
      [left, depth],
      [logoTo, depth],
      [logoTo, top],
      [from, top],
      [from, depth],
      [right, depth],
      [right, bottom],
    ],
    radius
  );
}

/** Closed polygon of horizontal and vertical edges with rounded corners, smaller where an edge is too short. */
function rounded(all: Corner[], radius: number): string {
  // Drop corners that are not corners: repeated points, and points in the middle of a straight line.
  const near = (a: number, b: number) => Math.abs(a - b) < 0.5;
  const distinct = all.filter(([x, y], i) => {
    const [px, py] = all[(i + all.length - 1) % all.length];
    return !(near(x, px) && near(y, py));
  });
  const points = distinct.filter(([x, y], i) => {
    const [px, py] = distinct[(i + distinct.length - 1) % distinct.length];
    const [nx, ny] = distinct[(i + 1) % distinct.length];
    return !((near(px, x) && near(x, nx)) || (near(py, y) && near(y, ny)));
  });

  return (
    points
      .map(([x, y], i) => {
        const [px, py] = points[(i + points.length - 1) % points.length];
        const [nx, ny] = points[(i + 1) % points.length];
        const before = Math.hypot(x - px, y - py);
        const after = Math.hypot(nx - x, ny - y);
        const r = Math.min(radius, before / 2, after / 2);
        const sx = x + ((px - x) / before) * r;
        const sy = y + ((py - y) / before) * r;
        const ex = x + ((nx - x) / after) * r;
        const ey = y + ((ny - y) / after) * r;
        const sweep = (x - px) * (ny - y) - (y - py) * (nx - x) > 0 ? 1 : 0;
        const n = (value: number) => value.toFixed(2);
        return `${i ? 'L' : 'M'}${n(sx)} ${n(sy)}A${n(r)} ${n(r)} 0 0 ${sweep} ${n(ex)} ${n(ey)}`;
      })
      .join('') + 'Z'
  );
}
