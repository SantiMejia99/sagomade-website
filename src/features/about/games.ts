// Four small games for one board of squares, one per product. Each plays itself until somebody takes over.
// `put` colours a square of the board: 1 solid, 2 striped. What moves is drawn with `glide`, between the squares too.
export type Put = (x: number, y: number, kind: 1 | 2, size?: number) => void;
export type Glide = (x: number, y: number, kind: 1 | 2) => void;

/** What the visitor does. Null while the game plays itself. */
export type Hands = {
  /** -1, 0 or 1: keys held down. */
  dx: number;
  dy: number;
  /** Presses since the last step. */
  taps: { left: number; right: number; up: number; down: number; fire: number };
  /** Where the finger is, in squares. Null with keys. */
  at: { x: number; y: number } | null;
  firing: boolean;
};

export type Game = {
  step: (seconds: number, hands: Hands | null) => void;
  draw: (put: Put, glide: Glide) => void;
  score: () => number;
  over: () => boolean;
};

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const any = (n: number) => Math.floor(Math.random() * n);
/** Goes most of the way to `to`, the same at any frame rate. */
const ease = (from: number, to: number, rate: number, s: number) => to + (from - to) * Math.exp(-rate * s);
/** How fast something goes that is steered with keys: it leaves at once and rolls out. A short press still counts. */
const steer = (speed: number, way: number, tap: number, top: number, s: number) =>
  ease(way || !tap ? speed : Math.sign(tap) * top * 0.6, way * top, way ? 22 : 16, s);

const DIGITS = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'];
function digit(put: Put, n: number, x: number, y: number) {
  [...DIGITS[n % 10]].forEach((row, j) => {
    for (let i = 0; i < 3; i++) if (Number(row) & (4 >> i)) put(x + i, y + j, 2);
  });
}

// --- Match Point: a rally ------------------------------------------------------------------------------------------

const TO_WIN = 7;
/** Every so many hits a second ball joins. */
const EXTRA_BALL = 12;

function rally(w: number, h: number): Game {
  type Ball = { x: number; y: number; vx: number; vy: number };
  const pace = Math.max(13, w * 0.5);
  const serve = (to: number): Ball => ({ x: w / 2, y: h / 2, vx: to * pace, vy: (Math.random() - 0.5) * 12 });
  let balls = [serve(1)];
  const pads = [h / 2, h / 2];
  const speeds = [0, 0];
  const points = [0, 0];
  let hits = 0;
  const half = 2;
  const nearest = (side: number) =>
    balls.filter(b => (side ? b.vx > 0 : b.vx < 0)).sort((a, b) => (side ? b.x - a.x : a.x - b.x))[0];
  return {
    step(s, hands) {
      [0, 1].forEach(side => {
        const ball = nearest(side);
        const speed = side || !hands ? 16 : 9.5 + points[1] * 0.7;
        if (side && hands?.at) {
          pads[1] = ease(pads[1], hands.at.y, 20, s);
          speeds[1] = 0;
        } else {
          speeds[side] =
            side && hands
              ? steer(speeds[1], hands.dy, hands.taps.down - hands.taps.up, 30, s)
              : ease(speeds[side], clamp(((ball ? ball.y : h / 2) - pads[side]) * 9, -speed, speed), 24, s);
          pads[side] += speeds[side] * s;
        }
        const inside = clamp(pads[side], half, h - 1 - half);
        if (inside !== pads[side]) speeds[side] = 0;
        pads[side] = inside;
      });
      for (const ball of [...balls]) {
        ball.x += ball.vx * s;
        ball.y += ball.vy * s;
        if (ball.y < 0 || ball.y > h - 1) {
          ball.y = clamp(ball.y, 0, h - 1);
          ball.vy *= -1;
        }
        const side = ball.vx > 0 ? 1 : 0;
        const edge = side ? w - 3 : 2;
        if (side ? ball.x < edge : ball.x > edge) continue;
        const off = ball.y - pads[side];
        if (Math.abs(off) <= half + 1 && Math.abs(ball.x - edge) < 2.5) {
          hits++;
          ball.vx = -Math.sign(ball.vx) * Math.min(pace * 2, Math.abs(ball.vx) + 0.7);
          ball.vy = clamp(off * 5 + ball.vy * 0.4, -16, 16);
          ball.x = edge;
          if (hits % EXTRA_BALL === 0 && balls.length < 3) balls.push(serve(side ? -1 : 1));
        } else if (ball.x < -2 || ball.x > w + 1) {
          points[1 - side]++;
          balls = balls.filter(b => b !== ball);
          if (!balls.length) balls = [serve(side ? -1 : 1)];
          if (!hands && Math.max(...points) >= TO_WIN) points.fill(0);
        }
      }
    },
    draw(put, glide) {
      const net = Math.floor(w / 2);
      for (let y = 0; y < h; y += 2) put(net, y, 2);
      digit(put, points[0], net - 5, 1);
      digit(put, points[1], net + 3, 1);
      for (let i = -half; i <= half; i++) {
        glide(1, pads[0] + i, 1);
        glide(w - 2, pads[1] + i, 1);
      }
      balls.forEach(b => {
        glide(b.x, b.y, 1);
        put(Math.round(b.x), Math.round(b.y), 1, 0.5);
      });
    },
    score: () => points[1],
    over: () => Math.max(...points) >= TO_WIN,
  };
}

// --- Finance app: balance the books --------------------------------------------------------------------------------

type Cells = [number, number][];
const PIECES: Cells[] = [
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
  ],
  [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
];
const turned = (cells: Cells): Cells => {
  const high = Math.max(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [high - y, x]);
};
const wide = (cells: Cells) => Math.max(...cells.map(c => c[0])) + 1;

function books(w: number, h: number): Game {
  const W = Math.min(12, w - 4);
  const left = Math.floor((w - W) / 2);
  const well = Array.from({ length: h }, () => new Uint8Array(W));
  let rows = 0;
  let ended = false;
  let next = any(7);
  let piece = { cells: PIECES[0], kind: 1 as 1 | 2, x: 0, y: 0 };
  /** How far the piece is on its way to the next row down, and where it is seen across. */
  let fallen = 0;
  let across = 0;
  let slide = 0;
  /** What a dropped piece leaves behind. */
  let trail: { x: number; y: number; k: number }[] = [];
  let plan: { x: number; turns: number } | null = null;

  const free = (cells: Cells, x: number, y: number) =>
    cells.every(([cx, cy]) => x + cx >= 0 && x + cx < W && y + cy < h && (y + cy < 0 || !well[y + cy][x + cx]));
  const spawn = () => {
    piece = { cells: PIECES[next], kind: next % 2 ? 1 : 2, x: Math.floor((W - wide(PIECES[next])) / 2), y: 0 };
    next = any(7);
    across = piece.x;
    fallen = 0;
    plan = null;
    if (!free(piece.cells, piece.x, piece.y)) ended = true;
  };
  const turn = () => {
    const cells = turned(piece.cells);
    for (const nudge of [0, -1, 1, -2, 2])
      if (free(cells, piece.x + nudge, piece.y)) {
        piece.cells = cells;
        piece.x += nudge;
        return;
      }
  };
  const move = (by: number) => {
    if (!free(piece.cells, piece.x + by, piece.y)) return false;
    piece.x += by;
    return true;
  };
  const land = () => {
    piece.cells.forEach(([x, y]) => piece.y + y >= 0 && (well[piece.y + y][piece.x + x] = piece.kind));
    for (let y = h - 1; y >= 0; )
      if (well[y].every(Boolean)) {
        well.splice(y, 1);
        well.unshift(new Uint8Array(W));
        rows++;
      } else y--;
    spawn();
  };
  const fall = () => (free(piece.cells, piece.x, piece.y + 1) ? !!++piece.y : (land(), false));

  /** Tries every place and takes the flattest, with the fewest holes. */
  const think = () => {
    let best = { cost: Infinity, x: 0, turns: 0 };
    let cells = piece.cells;
    for (let turns = 0; turns < 4; turns++, cells = turned(cells))
      for (let x = 0; x <= W - wide(cells); x++) {
        let y = piece.y;
        if (!free(cells, x, y)) continue;
        while (free(cells, x, y + 1)) y++;
        const full = (cx: number, cy: number) => well[cy][cx] || cells.some(c => c[0] + x === cx && c[1] + y === cy);
        const tops: number[] = [];
        let holes = 0;
        for (let cx = 0; cx < W; cx++) {
          let cy = 0;
          while (cy < h && !full(cx, cy)) cy++;
          tops.push(h - cy);
          for (; cy < h; cy++) if (!full(cx, cy)) holes++;
        }
        let done = 0;
        for (let cy = 0; cy < h; cy++) if (tops.every((_, cx) => full(cx, cy))) done++;
        const bumps = tops.reduce((a, t, i) => a + (i ? Math.abs(t - tops[i - 1]) : 0), 0);
        const cost = tops.reduce((a, b) => a + b, 0) * 0.51 + holes * 3.6 + bumps * 0.18 - done * 7.6;
        if (cost < best.cost) best = { cost, x, turns };
      }
    return { x: best.x, turns: best.turns };
  };

  for (let y = h - 3; y < h; y++)
    for (let x = 0; x < W; x++) if (x !== (y * 5) % W && (x * 7 + y) % 5) well[y][x] = 1 + ((x + y) % 2);
  spawn();
  return {
    step(s, hands) {
      if (ended) {
        if (!hands) {
          well.forEach(row => row.fill(0));
          rows = 0;
          ended = false;
          spawn();
        }
        return;
      }
      let speed = Math.max(0.09, 0.62 - rows * 0.03);
      if (hands) {
        for (let i = 0; i < hands.taps.up; i++) turn();
        for (let i = 0; i < hands.taps.left; i++) move(-1);
        for (let i = 0; i < hands.taps.right; i++) move(1);
        slide = hands.dx ? slide + s : 0;
        // A key that stays down starts to repeat.
        if (slide > 0.17) {
          move(hands.dx);
          slide -= 0.04;
        }
        if (hands.at) {
          const to = Math.round(hands.at.x - left - wide(piece.cells) / 2);
          for (let i = 0; i < 3 && piece.x !== to; i++) if (!move(Math.sign(to - piece.x))) break;
        }
        if (hands.dy > 0) speed = Math.min(speed, 0.045);
        if (hands.taps.fire) {
          const from = piece.y;
          while (free(piece.cells, piece.x, piece.y + 1)) piece.y++;
          for (let y = from; y < piece.y; y++)
            piece.cells.forEach(c => trail.push({ x: piece.x + c[0], y: y + c[1], k: (0.6 * (y - from)) / h + 0.15 }));
          land();
          return;
        }
      } else {
        plan ??= think();
        speed = 0.085;
      }
      across = ease(across, piece.x, 30, s);
      fallen += s / speed;
      if (fallen < 1) return;
      fallen = 0;
      if (!hands && plan) {
        if (plan.turns) {
          turn();
          plan.turns--;
        } else if (piece.x !== plan.x) move(Math.sign(plan.x - piece.x));
      }
      fall();
    },
    draw(put, glide) {
      trail.forEach(t => put(left + t.x, t.y, 1, t.k));
      trail = [];
      for (let y = 0; y < h; y++) {
        put(left - 1, y, 2);
        put(left + W, y, 2);
        for (let x = 0; x < W; x++) if (well[y][x]) put(left + x, y, well[y][x] as 1 | 2);
      }
      if (!ended) piece.cells.forEach(([x, y]) => glide(left + across + x, piece.y - 1 + fallen + y, piece.kind));
      if (left > 6) {
        PIECES[next].forEach(([x, y]) => put(left + W + 2 + x, 1 + y, next % 2 ? 1 : 2));
        if (rows > 9) digit(put, Math.floor(rows / 10), left - 9, 1);
        digit(put, rows, left - 5, 1);
      }
    },
    score: () => rows,
    over: () => ended,
  };
}

// --- sago-kit: squash the bugs, with two agents at your side -------------------------------------------------------

const BUGS = [
  ['101', '111', '010'],
  ['010', '111', '101'],
];

function bugs(w: number, h: number): Game {
  type Shot = { x: number; y: number; v: number };
  let swarm: { x: number; y: number; row: number }[] = [];
  let at = { x: 1, y: 2 };
  let way = 1;
  let level = 0;
  let march = 0;
  let foot = 0;
  let shots: Shot[] = [];
  let ship = w / 2;
  let speed = 0;
  /** The agents keep up, a little behind. */
  let crew = ship;
  /** Where the swarm is seen: it slides to where it is. */
  let seen = { x: 1, y: 2 };
  let ready = 0;
  let helpers = 0;
  let lives = 3;
  let safe = 0;
  let squashed = 0;
  /** Now and then the logo's S flies past. It is worth ten. */
  let guest: number | null = null;
  let guestIn = 9;
  const S = ['0111', '1000', '0110', '0001', '1110'];

  const start = () => {
    const across = Math.floor((w - 5) / 5);
    const down = h > 19 ? 3 : 2;
    swarm = Array.from({ length: across * down }, (_, i) => ({
      x: (i % across) * 5,
      y: Math.floor(i / across) * 4,
      row: Math.floor(i / across),
    }));
    at = { x: 1, y: 2 + Math.min(4, level) };
    seen = { x: 1, y: at.y - 6 };
    way = 1;
  };
  const again = () => {
    lives = 3;
    squashed = 0;
    level = 0;
    shots = [];
    start();
  };
  start();
  return {
    step(s, hands) {
      if (lives <= 0) {
        if (!hands) again();
        return;
      }
      // The march gets faster as there are fewer of them.
      march += s;
      if (march > Math.max(0.07, 0.1 + swarm.length * 0.03 - level * 0.05)) {
        march = 0;
        foot = 1 - foot;
        const xs = swarm.map(b => b.x + at.x);
        if (way > 0 ? Math.max(...xs) + 3 >= w - 1 : Math.min(...xs) <= 1) {
          way *= -1;
          at.y++;
        } else at.x += way;
      }
      if (Math.random() < s * (0.5 + level * 0.2) && swarm.length) {
        const b = swarm[any(swarm.length)];
        shots.push({ x: b.x + at.x + 1, y: b.y + at.y + 3, v: 9 });
      }
      guestIn -= s;
      if (guestIn <= 0 && guest === null) guest = -4;
      if (guest !== null) {
        guest += s * 7;
        if (guest > w) {
          guest = null;
          guestIn = 14;
        }
      }

      seen = { x: ease(seen.x, at.x, 18, s), y: ease(seen.y, at.y, 12, s) };

      // The ship
      ready -= s;
      safe -= s;
      const danger = shots.find(f => f.v > 0 && f.y > h - 10 && Math.abs(f.x - ship) < 2.6);
      let fire = false;
      if (hands) {
        speed = hands.at
          ? clamp((hands.at.x - ship) * 18, -60, 60)
          : steer(speed, hands.dx, hands.taps.right - hands.taps.left, 28, s);
        fire = hands.firing || hands.taps.fire > 0;
      } else {
        const low = swarm.length
          ? swarm.reduce((a, b) => (Math.abs(b.x + at.x - ship) < Math.abs(a.x + at.x - ship) ? b : a))
          : null;
        const to = danger ? ship + (danger.x > ship ? -5 : 5) : low ? low.x + at.x + 1 + way * 2 : w / 2;
        speed = ease(speed, clamp((to - ship) * 7, -15, 15), 16, s);
        fire = true;
      }
      const next = clamp(ship + speed * s, 4, w - 5);
      if (next !== ship + speed * s) speed = 0;
      ship = next;
      crew = ease(crew, ship, 14, s);
      if (fire && ready <= 0) {
        shots.push({ x: ship, y: h - 4, v: -30 });
        ready = hands ? 0.26 : 0.5;
      }
      helpers -= s;
      if (helpers <= 0) {
        // Your two agents shoot on their own.
        shots.push({ x: crew - 4, y: h - 3, v: -24 }, { x: crew + 4, y: h - 3, v: -24 });
        helpers = hands ? 1.1 : 1.8;
      }

      shots = shots.filter(f => {
        f.y += f.v * s;
        if (f.y < -1 || f.y > h) return false;
        if (f.v < 0) {
          const hit = swarm.findIndex(
            b => f.x > b.x + at.x - 0.6 && f.x < b.x + at.x + 2.6 && f.y >= b.y + at.y - 0.5 && f.y <= b.y + at.y + 3
          );
          if (hit >= 0) {
            swarm.splice(hit, 1);
            squashed++;
            return false;
          }
          if (guest !== null && f.y < 5 && f.x >= guest - 0.6 && f.x <= guest + 3.6) {
            guest = null;
            guestIn = 14;
            squashed += 10;
            return false;
          }
          return true;
        }
        if (safe <= 0 && f.y >= h - 3 && Math.abs(f.x - ship) < 1.8) {
          lives--;
          safe = 1.6;
          return false;
        }
        return true;
      });
      if (!swarm.length) {
        level++;
        start();
      } else if (Math.max(...swarm.map(b => b.y + at.y)) > h - 6) lives = 0;
    },
    draw(put, glide) {
      swarm.forEach(b =>
        BUGS[(foot + b.row) % 2].forEach((row, y) =>
          [...row].forEach((on, x) => on === '1' && glide(seen.x + b.x + x, seen.y + b.y + y, b.row % 2 ? 2 : 1))
        )
      );
      if (guest !== null)
        S.forEach((row, y) =>
          [...row].forEach((on, x) => on === '1' && glide(guest! + x, y, y === 1 || y === 0 ? 2 : 1))
        );
      shots.forEach(f => {
        glide(f.x, f.y, f.v < 0 ? 1 : 2);
        put(Math.round(f.x), Math.round(f.y), 1, 0.35);
      });
      if (lives > 0 && (safe <= 0 || Math.floor(safe * 8) % 2)) {
        glide(ship, h - 3, 1);
        for (let i = -1; i <= 1; i++) glide(ship + i, h - 2, 1);
        for (const side of [-4, 4]) glide(clamp(crew + side, 0, w - 1), h - 2, 2);
      }
      for (let i = 0; i < lives; i++) put(w - 1 - i * 2, 0, 1);
    },
    score: () => squashed,
    over: () => lives <= 0,
  };
}

// --- sagomade.com: the endless grid. Leave on one side and you come back on the other --------------------------------

/** One for every project on the site. */
const PROJECTS = 14;

function endless(w: number, h: number): Game {
  const middle = { x: Math.floor(w / 2), y: Math.floor(h / 2) };
  let body = Array.from({ length: 5 }, (_, i) => ({ x: middle.x - i, y: middle.y }));
  let way = { x: 1, y: 0 };
  let turns: { x: number; y: number }[] = [];
  /** Where the last square came from, and how far all of them are on their way to the next. */
  let tail = { x: middle.x - 5, y: middle.y };
  let gone = 0;
  let found = 0;
  let ended = false;
  let party = 0;
  const wrap = (p: { x: number; y: number }) => ({ x: (p.x + w) % w, y: (p.y + h) % h });
  const on = (p: { x: number; y: number }) => body.some(b => b.x === p.x && b.y === p.y);
  const place = () => {
    let p = { x: 0, y: 0 };
    do p = { x: any(w - 1), y: any(h - 1) };
    while (on(p));
    return p;
  };
  let prize = place();
  const isPrize = (p: { x: number; y: number }) =>
    p.x >= prize.x && p.x <= prize.x + 1 && p.y >= prize.y && p.y <= prize.y + 1;
  const far = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const x = Math.abs(a.x - b.x);
    const y = Math.abs(a.y - b.y);
    return Math.min(x, w - x) + Math.min(y, h - y);
  };
  const again = () => {
    body = Array.from({ length: 5 }, (_, i) => ({ x: middle.x - i, y: middle.y }));
    way = { x: 1, y: 0 };
    tail = { x: middle.x - 5, y: middle.y };
    gone = 0;
    turns = [];
    found = 0;
    ended = false;
    prize = place();
  };
  return {
    step(s, hands) {
      if (ended) {
        if (!hands) again();
        return;
      }
      party -= s;
      if (hands) {
        const ask = (x: number, y: number) => {
          const last = turns[turns.length - 1] ?? way;
          if (turns.length < 3 && (x ? last.y : last.x)) turns.push({ x, y });
        };
        if (hands.taps.left) ask(-1, 0);
        if (hands.taps.right) ask(1, 0);
        if (hands.taps.up) ask(0, -1);
        if (hands.taps.down) ask(0, 1);
      }
      gone += s / Math.max(0.05, (hands ? 0.1 : 0.085) - found * 0.002);
      if (gone < 1) return;
      gone %= 1;
      if (hands?.at && !turns.length) {
        // Towards the pointer, one corner at a time.
        const x = hands.at.x - body[0].x;
        const y = hands.at.y - body[0].y;
        if (
          way.x
            ? Math.abs(y) > 1 && (x * way.x <= 0 || Math.abs(y) > Math.abs(x))
            : Math.abs(x) > 1 && (y * way.y <= 0 || Math.abs(x) > Math.abs(y))
        )
          way = way.x ? { x: 0, y: Math.sign(y) } : { x: Math.sign(x), y: 0 };
      } else if (hands) way = turns.shift() ?? way;
      else {
        const ways = [way, { x: way.y, y: way.x }, { x: -way.y, y: -way.x }];
        const open = ways.filter(d => !on(wrap({ x: body[0].x + d.x, y: body[0].y + d.y })));
        const cost = (d: typeof way) => far(wrap({ x: body[0].x + d.x, y: body[0].y + d.y }), prize);
        way = open.sort((a, b) => cost(a) - cost(b))[0] ?? way;
      }
      const head = wrap({ x: body[0].x + way.x, y: body[0].y + way.y });
      if (on(head)) {
        ended = true;
        gone = 1;
        return;
      }
      body.unshift(head);
      tail = body[body.length - 1];
      if (isPrize(head)) {
        found++;
        if (found % PROJECTS === 0) party = 3;
        body.push(...Array.from({ length: 2 }, () => ({ ...body[body.length - 1] })));
        prize = place();
      }
      body.pop();
    },
    draw(put, glide) {
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) put(prize.x + x, prize.y + y, 1);
      body.forEach((b, i) => {
        const from = body[i + 1] ?? tail;
        // Over the edge it is one square on, not a whole board back.
        const step = (d: number) => (Math.abs(d) > 1 ? -Math.sign(d) : d);
        const x = b.x - step(b.x - from.x) * (1 - gone);
        const y = b.y - step(b.y - from.y) * (1 - gone);
        const kind = i < 2 || Math.floor(i / 2) % 2 ? 1 : 2;
        glide(x, y, kind);
        // Half out on one side is half in on the other.
        if (x < 0 || x > w - 1) glide(x < 0 ? x + w : x - w, y, kind);
        if (y < 0 || y > h - 1) glide(x, y < 0 ? y + h : y - h, kind);
      });
      // All the projects found: rings run out over the whole board.
      if (party > 0)
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++)
            if (Math.floor(Math.hypot(x - w / 2, y - h / 2) - (3 - party) * 14) % 6 === 0)
              put(x, y, (x + y) % 2 ? 1 : 2);
    },
    score: () => found,
    over: () => ended,
  };
}

export type Tap = keyof Hands['taps'];
/** `unit` names what is counted, `uses` the keys that do something, and the other two say how to play. */
export type GameInfo = {
  make: (w: number, h: number) => Game;
  unit: string;
  uses: Tap[];
  keys: string;
  touch: string;
};
export const games: Record<string, GameInfo> = {
  match: {
    make: rally,
    unit: 'Points',
    uses: ['up', 'down'],
    keys: 'The right side is yours. Up and down to move',
    touch: 'The right side is yours. Slide',
  },
  finance: {
    make: books,
    unit: 'Rows',
    uses: ['left', 'up', 'down', 'right', 'fire'],
    keys: 'Left and right to move, up to turn, space to drop',
    touch: 'Slide to move, tap to turn',
  },
  kit: {
    make: bugs,
    unit: 'Bugs',
    uses: ['left', 'right', 'fire'],
    keys: 'Left and right to move, space to shoot',
    touch: 'Slide to move and shoot',
  },
  site: {
    make: endless,
    unit: 'Projects',
    uses: ['left', 'up', 'down', 'right'],
    keys: 'The arrows steer. The edges are open',
    touch: 'Touch where to go',
  },
};
