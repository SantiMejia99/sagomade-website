// A page button's hover. Pixels break off the button's outline and travel inward, each to its own place, so that the button
// is built around the pointer from its own border; those at the bottom go down and lay the lines of the echo. Then the
// button follows the pointer a little: the face leans most, its words and icon a touch more, and the lines trail behind,
// like a small stack of cards. Leaving takes it apart again, back into the outline.
// Drawn on a canvas a little larger than the button, so that the echo fits.

const CELL = 4;
const PAD = 12; // room around the button, in px; a whole number of cells, so that the grid starts at the button's corner
const RADIUS = 10;
const SCATTER = 3; // how uneven the edge of the built part is, in cells
const FLIGHT = 7; // how long a pixel is on its way, in cells the built part grows
const LIFT = 4;
const LEAN = { x: 3, y: 1.5 }; // how far the face goes towards the pointer, in px
const FOLLOW = 90; // ms; larger is lazier
/** The echo, line by line: how far it reaches below the button, and where the gap above it ends. */
const LINES = [
  { down: 4, gap: 2 },
  { down: 7, gap: 6 },
];
const DEPTH = 7; // the lowest line stays where it is when the face leans; those above it go along in part

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const threshold = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const smooth = (v: number) => v * v * (3 - 2 * v);

interface Point {
  x: number;
  y: number;
}
interface State {
  /** Filled: hovered, or the choice in use. */
  filled: boolean;
  /** Lifted: hovered and not pressed. */
  lifted: boolean;
}

export function pixelFace(canvas: HTMLCanvasElement, face: HTMLElement) {
  const g = canvas.getContext('2d')!;
  const ink = getComputedStyle(face).getPropertyValue('--pb-ink');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let state: State = { filled: false, lifted: false };
  let fill = 0; // 0 to 1
  let lift = 0;
  let pointer: Point | null = null; // 0 to 1 across and down; null for the keyboard
  let origin: Point = { x: 0, y: 0.5 }; // where the pixels come from, or go back to
  const lean: Point = { x: 0, y: 0 }; // -1 to 1
  let raf = 0;
  let last = 0;

  function draw(up: number) {
    const w = face.offsetWidth;
    const h = face.offsetHeight;
    if (!fill && !lift) {
      canvas.width = canvas.height = 0; // at rest there is nothing to keep
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const width = Math.round((w + 2 * PAD) * dpr);
    const height = Math.round((h + 2 * PAD) * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${w + 2 * PAD}px`;
      canvas.style.height = `${h + 2 * PAD}px`;
    }
    /** One pixel, placed in cells from the button's corner. */
    const pixel = (x: number, y: number) => {
      const at = (v: number) => Math.round((v * CELL + PAD) * dpr);
      g.rect(at(x), at(y), at(x + 1) - at(x), at(y + 1) - at(y));
    };
    const shape = (right = 0, down = 0) => {
      g.beginPath();
      g.roundRect((PAD + right) * dpr, (PAD + down) * dpr, w * dpr, h * dpr, RADIUS * dpr);
      g.fill();
    };
    const paint = (mode: GlobalCompositeOperation) => (g.globalCompositeOperation = mode);

    g.clearRect(0, 0, width, height);
    g.fillStyle = ink;

    // The finished button and its echo.
    paint('source-over');
    if (up)
      for (let i = LINES.length - 1; i >= 0; i--) {
        const layer = (down: number) => {
          const behind = (-down / DEPTH) * up;
          shape(lean.x * LEAN.x * behind, down * up + lean.y * LEAN.y * behind);
        };
        layer(LINES[i].down);
        paint('destination-out');
        layer(LINES[i].gap);
        paint('source-over');
      }
    shape();
    if (fill === 1) return;

    // Only what has been built of it, and the pixels on their way from the outline.
    const ox = (origin.x * w) / CELL;
    const oy = (origin.y * h) / CELL;
    const cols = Math.ceil(w / CELL);
    const rows = h / CELL;
    const farthest = Math.hypot(Math.max(ox, cols - ox), Math.max(oy, rows + 2 - oy));
    const front = (1 - (1 - fill) ** 1.5) * (farthest + SCATTER + FLIGHT);
    const flying: Point[] = [];
    let built = 0;
    g.beginPath();
    for (let y = -1; y < rows + 3; y++)
      for (let x = -1; x <= cols; x++) {
        const away = Math.hypot(x + 0.5 - ox, y + 0.5 - oy);
        const flown = (front - away - threshold(x, y) * SCATTER) / FLIGHT;
        if (flown <= 0) continue;
        if (flown >= 1) {
          pixel(x, y);
          built++;
          continue;
        }
        if (x < 0 || y < 0 || x >= cols || y > rows || (y === rows && !up)) continue; // no button there to build
        // From the nearest side, straight in. It lets go slowly and only every second place along the outline sends one, so
        // that the outline is seen breaking up into pixels.
        const right = w / CELL - 1;
        const sides = [y, rows - 1 - y, x, right - x];
        const near = Math.min(...sides);
        const side = sides.indexOf(near);
        if ((side < 2 ? x : y) % 2 || threshold(x, y) > 0.5) continue;
        const gone = Math.round(near * flown ** 2);
        flying.push(
          [
            { x, y: gone },
            { x, y: rows - 1 - gone },
            { x: gone, y },
            { x: right - gone, y },
          ][side]
        );
      }
    // Filling an empty path does nothing, and would leave the whole button standing.
    if (built) {
      paint('destination-in');
      g.fill();
      paint('source-over');
    } else g.clearRect(0, 0, width, height);
    // Nothing leaves the outline, except downward into the echo.
    g.save();
    g.beginPath();
    g.roundRect(PAD * dpr, PAD * dpr, w * dpr, h * dpr, RADIUS * dpr);
    g.rect((PAD + RADIUS) * dpr, (PAD + h) * dpr, (w - 2 * RADIUS) * dpr, LINES[0].down * up * dpr);
    g.clip();
    g.beginPath();
    for (const { x, y } of flying) pixel(x, y);
    g.fill();
    g.restore();
  }

  function frame(now: number) {
    raf = 0;
    const dt = last ? Math.min(50, now - last) : 16;
    last = now;
    const jump = still.matches;
    const move = (v: number, to: number, ms: number) =>
      jump ? to : to > v ? Math.min(to, v + dt / ms) : Math.max(to, v - dt / ms);
    if ((fill === 0 || fill === 1) && pointer) origin = pointer;
    fill = move(fill, state.filled ? 1 : 0, state.filled ? 520 : 340);
    // The lift waits until most of the button is there.
    const raise = state.lifted && !jump && fill > 0.35 ? 1 : 0;
    lift = move(lift, raise, raise ? 300 : 180);

    const aim = (v: number | undefined) => (v === undefined || !state.lifted || jump ? 0 : v * 2 - 1);
    const to = { x: aim(pointer?.x), y: aim(pointer?.y) };
    let settled = true;
    for (const axis of ['x', 'y'] as const) {
      lean[axis] += (to[axis] - lean[axis]) * (1 - Math.exp(-dt / FOLLOW));
      if (Math.abs(to[axis] - lean[axis]) < 0.005) lean[axis] = to[axis];
      else settled = false;
    }

    const up = smooth(lift);
    const x = lean.x * LEAN.x * up;
    const y = lean.y * LEAN.y * up;
    face.style.transform = lift ? `translate(${x.toFixed(2)}px, ${(y - LIFT * up).toFixed(2)}px)` : '';
    face.style.setProperty('--pb-lean-x', `${(x / 2).toFixed(2)}px`);
    face.style.setProperty('--pb-lean-y', `${(y / 2).toFixed(2)}px`);
    draw(up);
    if (settled && fill === (state.filled ? 1 : 0) && lift === (state.lifted && !jump ? 1 : 0)) last = 0;
    else raf = requestAnimationFrame(frame);
  }
  const run = () => (raf ||= requestAnimationFrame(frame));

  return {
    set(next: State) {
      state = next;
      run();
    },
    /** Where the pointer is on the button, 0 to 1 across and down; null when the keyboard is used. */
    point(to: Point | null) {
      pointer = to;
      if (!to) origin = { x: 0, y: 0.5 };
      run();
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
