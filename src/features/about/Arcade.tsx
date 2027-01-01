import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { products, type Product } from './builds';
import { projects } from './data';
import { games, type Game, type Hands, type Tap } from './games';
import { isInFront } from '@/lib/page-scroller';
import { useSize } from './hooks';
import Tile from './Tile';
import { clean, useLoop } from './useLoop';

/** About how many squares the board has, whatever its shape. */
const SQUARES = 620;
/** Untouched, the board moves on to the next product. */
const NEXT_MS = 12000;
/** This far inside the board the mouse means it, and the arrow keys are for the game. Scrolling past does not count. */
const MEANT = 8;
/** Without a move for this long, the game goes on by itself. */
const IDLE = { touch: 5, keys: 8 };
/** A new game comes up in this time, in seconds. */
const COMING = 0.35;
/** A lost game stays on the board this long, in seconds. */
const LOST = 1.4;
const SECRET = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a';

type Props = { product: Product; onProduct: (product: Product) => void };
type Means = keyof typeof IDLE;
const noTaps = () => ({ left: 0, right: 0, up: 0, down: 0, fire: 0 });
const KEYS: Record<string, Tap> = {
  ArrowLeft: 'left',
  a: 'left',
  ArrowRight: 'right',
  d: 'right',
  ArrowUp: 'up',
  w: 'up',
  ArrowDown: 'down',
  s: 'down',
  ' ': 'fire',
};

const typing = (el: EventTarget | null) => !!(el as HTMLElement)?.closest?.('input, textarea, [role=dialog]');
const TURN = { left: 0, up: 90, right: 180, down: 270, fire: 0 };

const best = (id: string) => Number(localStorage.getItem(`best-${id}`) ?? 0);

/** One small game per product. Each plays itself until somebody presses an arrow key over it, and again once they stop. */
export default function Arcade({ product, onProduct }: Props) {
  const [box, { w, h }] = useSize<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  /** What the visitor plays with. Null while the game plays itself. */
  const [means, setMeans] = useState<Means | null>(null);
  /** The mouse is on the board: the next arrow key takes over. */
  const [ready, setReady] = useState(false);
  const [down, setDown] = useState<Tap[]>([]);
  const [score, setScore] = useState(0);
  const [colours, setColours] = useState(false);
  const info = games[product.id];

  // Square squares, however wide or tall the tile is.
  const cell = w && h ? Math.max(9, Math.min(w / 20, Math.sqrt((w * h) / SQUARES))) : 0;
  const columns = cell ? Math.floor(w / cell) : 0;
  const rows = cell ? Math.floor(h / cell) : 0;

  const game = useRef<{
    now: Game;
    id: string;
    columns: number;
    rows: number;
    seen: number;
    age: number;
    lost: number;
  } | null>(null);
  const board = useRef({ now: new Float32Array(0), to: new Uint8Array(0), kind: new Uint8Array(0) });
  const hands = useRef<Hands>({ dx: 0, dy: 0, taps: noTaps(), at: null, firing: false });
  const held = useRef(new Set<Tap>());
  const idle = useRef(0);
  const mine = useRef(0);
  const pointer = useRef({ way: 0, x: 0, y: 0, t: 0, first: false });

  const fresh = useCallback(
    (age = 0) => {
      if (columns < 12 || rows < 10) return;
      game.current = { now: info.make(columns, rows), id: product.id, columns, rows, seen: 0, age, lost: 0 };
      mine.current = 0;
      setScore(0);
      if (board.current.now.length !== columns * rows)
        board.current = {
          now: new Float32Array(columns * rows),
          to: new Uint8Array(columns * rows),
          kind: new Uint8Array(columns * rows),
        };
    },
    [info, product.id, columns, rows]
  );

  useEffect(() => {
    const g = game.current;
    if (g && g.id === product.id && g.columns === columns && g.rows === rows) return;
    fresh(g?.id === product.id ? COMING : 0); // a board of another size is there at once
  }, [fresh, product.id, columns, rows]);

  const letGo = useCallback(() => {
    held.current.clear();
    hands.current = { dx: 0, dy: 0, taps: noTaps(), at: null, firing: false };
    setDown([]);
    setMeans(null);
  }, []);
  /** The game goes on from where it is. */
  const lead = useCallback(() => {
    const on = (t: Tap) => (held.current.has(t) ? 1 : 0);
    hands.current.dx = on('right') - on('left');
    hands.current.dy = on('down') - on('up');
    hands.current.firing = held.current.has('fire');
    setDown([...held.current]);
  }, []);
  const press = useCallback(
    (tap: Tap) => {
      idle.current = 0;
      setMeans('keys');
      hands.current.at = null;
      if (held.current.has(tap)) return;
      hands.current.taps[tap]++;
      held.current.add(tap);
      lead();
    },
    [lead]
  );
  const release = useCallback((tap: Tap) => void (held.current.delete(tap) && lead()), [lead]);

  useEffect(() => {
    if (means || ready) return;
    const timer = setTimeout(() => onProduct(products[(products.indexOf(product) + 1) % products.length]), NEXT_MS);
    return () => clearTimeout(timer);
  }, [product, onProduct, means, ready]);

  // An old secret. It gives the squares the colours of the projects, for as long as you stay.
  useEffect(() => {
    let typed: string[] = [];
    const listen = (e: KeyboardEvent) => {
      if (!isInFront(box.current)) return;
      typed = [...typed, e.key].slice(-10);
      if (typed.join(' ') === SECRET) setColours(on => !on);
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, [box]);

  // Keys count for whoever has the mouse on the board, the game in hand, or has tabbed to it. Everybody else scrolls.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || !isInFront(box.current)) return;
      if (!means && !ready && e.target !== box.current) return;
      if (e.key === 'Escape' && means) {
        e.preventDefault(); // or it puts the whole page away
        pointer.current.way = 0;
        setReady(false);
        return letGo();
      }
      const tap = KEYS[e.key];
      // A key this game has no use for scrolls the page, but not in the middle of a game.
      if (!tap || (!means && !info.uses.includes(tap))) return;
      // Space on a button is for the button.
      if (tap === 'fire' && !means && !ready && (e.target as HTMLElement).closest?.('a, button')) return;
      e.preventDefault();
      if (info.uses.includes(tap)) press(tap);
    };
    const up = (e: KeyboardEvent) => {
      const tap = KEYS[e.key];
      if (!tap || !held.current.has(tap)) return;
      e.preventDefault(); // or Space also presses the button that has the focus
      release(tap);
    };
    const away = () => {
      held.current.clear();
      lead();
    };
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', away);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', away);
    };
  }, [means, ready, info, press, release, lead, letGo, box]);

  // A press anywhere else gives the game back, so the page scrolls again.
  useEffect(() => {
    if (!means) return;
    const listen = (e: globalThis.PointerEvent) =>
      !box.current?.closest('.about-arcade')?.contains(e.target as Node) && letGo();
    document.addEventListener('pointerdown', listen);
    return () => document.removeEventListener('pointerdown', listen);
  }, [means, letGo, box]);

  const dots = useRef<HTMLCanvasElement | null>(null); // the empty board, drawn once
  const wake = useLoop(box, (seconds, still) => {
    const g = game.current;
    if (!g || !canvas.current) return;
    const watching = !means;
    g.age += seconds;
    if (g.now.over()) {
      g.lost += seconds;
      if (g.lost > LOST) return fresh();
    } else if (means || !still) {
      g.now.step(seconds, means ? hands.current : null);
      hands.current.taps = noTaps();
      const more = g.now.score() - g.seen;
      g.seen += more;
      // Only what the visitor scored counts for the visitor.
      if (means && more > 0) {
        mine.current += more;
        setScore(mine.current);
        if (mine.current > best(product.id)) localStorage.setItem(`best-${product.id}`, String(mine.current));
      }
    }
    if (means) {
      idle.current = held.current.size || (means === 'touch' && hands.current.firing) ? 0 : idle.current + seconds;
      if (idle.current > IDLE[means]) letGo();
    }

    const { now, to, kind } = board.current;
    to.fill(0);
    const movers: number[] = [];
    g.now.draw(
      (x, y, v, size = 1) => {
        if (x < 0 || y < 0 || x >= columns || y >= rows) return;
        const i = y * columns + x;
        if (size < 1) {
          // Only a trace: it is there at once and fades.
          if (now[i] < size) {
            now[i] = size;
            kind[i] = v;
          }
        } else to[i] = v;
      },
      (x, y, v) => movers.push(x, y, v)
    );
    const ctx = clean(canvas.current, w, h);
    const left = (w - columns * cell) / 2;
    const top = (h - rows * cell) / 2;
    // A lost game sinks into the board, and the next one comes up.
    const full = g.lost ? Math.max(0, 1 - g.lost / (LOST * 0.8)) : still ? 1 : Math.min(1, g.age / COMING);
    const square = (x: number, y: number, size: number, striped: boolean) => {
      if (striped) for (let k = 0; k < size; k += 3) ctx.fillRect(x, y + k, size, Math.min(1.5, size - k));
      else ctx.fillRect(x, y, size, size);
    };
    dots.current ??= document.createElement('canvas');
    const layout = [w, h, columns, rows, cell].join();
    if (dots.current.dataset.layout !== layout) {
      dots.current.dataset.layout = layout;
      const empty = clean(dots.current, w, h);
      empty.fillStyle = '#464646';
      for (let i = 0; i < now.length; i++)
        empty.fillRect(left + ((i % columns) + 0.5) * cell - 1, top + (Math.floor(i / columns) + 0.5) * cell - 1, 2, 2);
    }
    ctx.drawImage(dots.current, 0, 0, w, h);
    const side = (k: number) => 2 + (cell - 2 - Math.max(2, cell * 0.12)) * k;
    const colour = (i: number, j: number) => (colours ? projects[(i + j * 3) % projects.length].colour : '#fff');
    for (let i = 0; i < now.length; i++) {
      const target = to[i] ? full : 0;
      if (to[i]) kind[i] = to[i];
      // There at once, slow to fade: that leaves the trails.
      now[i] +=
        target > now[i] || (still && watching) ? target - now[i] : (target - now[i]) * Math.min(1, seconds * 11);
      if (now[i] < 0.05) continue;
      const x = left + (i % columns) * cell;
      const y = top + Math.floor(i / columns) * cell;
      const size = side(now[i]);
      const off = (cell - size) / 2;
      ctx.clearRect(x + cell / 2 - 1, y + cell / 2 - 1, 2, 2); // no dot between its stripes
      ctx.fillStyle = colour(i % columns, Math.floor(i / columns));
      square(x + off, y + off, size, kind[i] === 2);
    }
    // What moves goes over it, also between the squares.
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, columns * cell, rows * cell);
    ctx.clip();
    const size = side(full);
    if (full > 0.05)
      for (let m = 0; m < movers.length; m += 3) {
        const [x, y, v] = movers.slice(m, m + 3);
        ctx.fillStyle = colour(Math.max(0, Math.round(x)), Math.max(0, Math.round(y)));
        square(left + (x + 0.5) * cell - size / 2, top + (y + 0.5) * cell - size / 2, size, v === 2);
      }
    ctx.restore();
    if (still && watching) return false;
  });
  useEffect(() => wake.current(), [wake, product, means, w, h, colours]);

  const place = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    hands.current.at = {
      x: (e.clientX - r.left - (w - columns * cell) / 2) / cell - 0.5,
      y: (e.clientY - r.top - (h - rows * cell) / 2) / cell - 0.5,
    };
  };
  const onPointerMove = (e: PointerEvent) => {
    const p = pointer.current;
    if (e.pointerType === 'mouse') {
      p.way += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (p.way > MEANT) setReady(true);
    } else if (means === 'touch') {
      idle.current = 0;
      place(e);
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      idle.current = 0;
      return setMeans('keys');
    }
    Object.assign(pointer.current, { x: e.clientX, y: e.clientY, t: performance.now(), first: !means });
    idle.current = 0;
    setMeans('touch');
    place(e);
    hands.current.firing = true;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    const p = pointer.current;
    hands.current.firing = false;
    const tapped = Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10 && performance.now() - p.t < 300;
    if (tapped && !p.first && product.id === 'finance') hands.current.taps.up++;
  };

  const top = Math.max(best(product.id), score);
  const hint = means === 'touch' ? info.touch : means || ready ? info.keys : product.what;
  return (
    <Tile
      area='arcade'
      title='What I’m building'
      note={
        <>
          <b>{product.name}</b> {hint}
        </>
      }
    >
      <span className='about-count' aria-hidden>
        {means && `${info.unit} ${score}${top ? `, best ${top}` : ''}`}
      </span>
      <div
        ref={box}
        className='about-board'
        data-game={product.id}
        data-means={means ?? undefined}
        tabIndex={0}
        role='application'
        aria-label={`${product.name}, a small game that plays itself. The arrow keys take over, Escape gives it back.`}
        onBlur={() => means === 'keys' && letGo()}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        // The touch turned out to be a scroll.
        onPointerCancel={() => (pointer.current.first ? letGo() : (hands.current.firing = false))}
        onPointerLeave={() => {
          pointer.current.way = 0;
          setReady(false);
        }}
      >
        <canvas ref={canvas} aria-hidden />
      </div>
      <div className='about-foot'>
        <div className='about-tabs' role='group' aria-label='Products'>
          {products.map(p => (
            <button key={p.id} type='button' aria-pressed={p === product} onClick={() => onProduct(p)}>
              {p.name}
            </button>
          ))}
        </div>
        <div className='about-pad' aria-hidden>
          {info.uses.map(tap => (
            <span
              key={tap}
              data-key={tap}
              data-down={down.includes(tap) || undefined}
              onPointerDown={e => {
                e.preventDefault();
                press(tap);
              }}
              onPointerUp={() => release(tap)}
              onPointerLeave={() => release(tap)}
              onPointerCancel={() => release(tap)}
            >
              <svg viewBox='0 0 12 12' fill='currentColor' style={{ rotate: `${TURN[tap]}deg` }}>
                {tap === 'fire' ? <path d='M0 7h12v2H0z' /> : <path d='M9 1v10L2 6z' />}
              </svg>
            </span>
          ))}
        </div>
      </div>
    </Tile>
  );
}
