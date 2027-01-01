import { memo, useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { contains, run, type Body, type Pull } from './heap';
import { prefersStill, useSize } from './hooks';
import { FAMILY, shapeOf } from './shapes';
import Tile from './Tile';
import { clean, useLoop } from './useLoop';

const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const FIRST = 'SAGOMADE';
const MOST = 40;
const PULL = 2100;
const WAYS = {
  down: { x: 0, y: 1, turn: 0 },
  left: { x: -1, y: 0, turn: 90 },
  up: { x: 0, y: -1, turn: 180 },
  right: { x: 1, y: 0, turn: 270 },
  none: { x: 0, y: 0, turn: 0 },
};
type Way = keyof typeof WAYS;
const NAMES: Record<Way, string> = { down: 'Down', left: 'Left', up: 'Up', right: 'Right', none: 'Float' };
const PRIMARY = ['#e0422b', '#f2b61f', '#2f62c9'];

/** A box of his own letters: type to drop them in, throw them about, choose which way is down. Some words do things. */
export default memo(function Typeface() {
  const [box, { w, h }] = useSize<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const keys = useRef<HTMLDivElement>(null);
  const bodies = useRef<Body[]>([]);
  const pull = useRef<Pull>(null);
  const [way, setWay] = useState<Way>('down');
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(0);
  const [secret, setSecret] = useState<string | null>(null);
  const typed = useRef('');
  const idle = useRef(0);
  const begun = useRef(false);
  const force = useRef(1);

  useEffect(() => {
    let gone = false;
    const go = () => !gone && setReady(true);
    document.fonts.load(`100px ${FAMILY}`).then(go, go);
    return () => {
      gone = true;
    };
  }, []);

  // The box is always comfortably full: the more letters, the smaller they are.
  const resize = useCallback(() => {
    const n = Math.max(FIRST.length, bodies.current.length);
    const size = Math.min(h * 0.46, w * 0.24, Math.sqrt((w * h * 0.4) / n));
    bodies.current.forEach(b => (b.to = size));
    return size;
  }, [w, h]);

  const drawn = useRef(''); // what the canvas shows
  const draw = () => {
    const ctx = clean(canvas.current!, w, h);
    ctx.font = `100px ${FAMILY}`;
    for (const b of bodies.current) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.turn);
      ctx.fillStyle = b.colour;
      // The ink height of the letter is one unit.
      const m = ctx.measureText(b.char);
      const k = b.size / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
      ctx.translate(b.shape.draw.x * b.size, b.shape.draw.y * b.size);
      ctx.scale(k, k);
      ctx.fillText(b.char, 0, 0);
      ctx.restore();
    }
  };
  const wake = useLoop(box, (seconds, still) => {
    if (!ready || !canvas.current || !w) return;
    if (!begun.current) {
      begun.current = true;
      const size = Math.min(h * 0.46, w * 0.24);
      const wide = Math.min(w / FIRST.length, size * 1.15);
      [...FIRST].forEach((char, i) =>
        bodies.current.push({
          char,
          shape: shapeOf(char),
          size: size * 0.4,
          to: size,
          colour: '#fff',
          x: w / 2 + (i - (FIRST.length - 1) / 2) * wide,
          y: h * (0.16 + 0.24 * ((i * 5) % 3) * 0.5),
          turn: (i % 3) - 1,
          vx: 0,
          vy: 0,
          vt: (i % 2 ? 1 : -1) * 2,
        })
      );
      resize();
      setCount(bodies.current.length);
    }
    const down = WAYS[way];
    const world = {
      w,
      h,
      gx: down.x * PULL * force.current,
      gy: down.y * PULL * force.current,
      drag: way === 'none' ? 0.12 : 0.18,
    };
    for (let i = still ? 150 : 1; i > 0; i--) run(bodies.current, world, pull.current, still ? 1 / 60 : seconds);

    // Drawn only when something has moved that the eye can see.
    const look = [w, h, window.devicePixelRatio]
      .concat(bodies.current.flatMap(b => [b.x * 4, b.y * 4, b.turn * b.size * 2, b.size * 4].map(Math.round)))
      .join();
    const seen = look + bodies.current.map(b => b.char + b.colour).join();
    if (seen !== drawn.current) {
      drawn.current = seen;
      draw();
    }
    if (still) return false;
    idle.current += seconds;
    if (idle.current > 3.4 && way !== 'none' && bodies.current.length) {
      // Left alone, one of them gets restless.
      idle.current = 0;
      const b = bodies.current[Math.floor(Math.random() * bodies.current.length)];
      b.vx -= down.x * 620 - (Math.random() - 0.5) * 160;
      b.vy -= down.y * 620 - (Math.random() - 0.5) * 160;
      b.vt += (Math.random() - 0.5) * 7;
    }
  });
  useEffect(() => {
    resize();
    // Letters outside a box that got smaller come back in.
    bodies.current.forEach(b => {
      b.x = Math.max(b.size / 2, Math.min(w - b.size / 2, b.x));
      b.y = Math.max(b.size / 2, Math.min(h - b.size / 2, b.y));
    });
    wake.current();
  }, [wake, resize, w, h, way, ready]);

  const blow = (x: number, y: number, power = 1) =>
    bodies.current.forEach(b => {
      const far = Math.max(50, Math.hypot(b.x - x, b.y - y));
      const kick = Math.min(1700, 260000 / far) * power;
      b.vx += ((b.x - x) / far) * kick - WAYS[way].x * 300;
      b.vy += ((b.y - y) / far) * kick - WAYS[way].y * 300;
      b.vt += (Math.random() - 0.5) * 14;
    });

  const SECRETS: Record<string, [string, () => void]> = {
    MOON: ['One sixth of the pull', () => (force.current = 1 / 6)],
    EARTH: ['Back on the ground', () => (force.current = 1)],
    BOOM: ['Boom', () => blow(w / 2, h * 0.9, 1.6)],
    BAUHAUS: ['Dessau, 1925', () => bodies.current.forEach((b, i) => (b.colour = PRIMARY[i % 3]))],
    SAGO: ['That is me', () => bodies.current.forEach(b => (b.vt += 18))],
    UP: ['Look out above', () => setWay('up')],
  };

  const add = (char: string) => {
    if (!ready || !w) return;
    idle.current = 0;
    const key = keys.current?.querySelector<HTMLElement>(`[data-key='${char}']`);
    if (!prefersStill())
      key?.animate([{ background: '#fff', color: '#191919', transform: 'translateY(3px)' }, {}], {
        duration: 380,
        easing: 'ease-out',
      });
    const list = bodies.current;
    if (list.length >= MOST) list.shift();
    const size = Math.min(h * 0.46, w * 0.24, Math.sqrt((w * h * 0.4) / Math.max(FIRST.length, list.length + 1)));
    // It drops in above its own key, on the side that is up now.
    const r = box.current!.getBoundingClientRect();
    const k = key?.getBoundingClientRect();
    const over = k ? Math.max(size * 0.6, Math.min(w - size * 0.6, k.left + k.width / 2 - r.left)) : w / 2;
    const { x, y } = WAYS[way];
    const edge = size * 0.62;
    list.push({
      char,
      shape: shapeOf(char),
      size: size * 0.3,
      to: size,
      colour: '#fff',
      x: x ? (x > 0 ? edge : w - edge) : over,
      y: y ? (y > 0 ? edge : h - edge) : h / 2,
      turn: (Math.random() - 0.5) * 0.9,
      vx: x * 300 + (Math.random() - 0.5) * 120,
      vy: y * 300 + (y ? 0 : (Math.random() - 0.5) * 200),
      vt: (Math.random() - 0.5) * 6,
    });
    resize();
    setCount(list.length);
    typed.current = (typed.current + char).slice(-8);
    const word = Object.keys(SECRETS).find(s => typed.current.endsWith(s));
    if (word) {
      typed.current = '';
      setSecret(SECRETS[word][0]);
      setTimeout(() => SECRETS[word][1](), 350);
      setTimeout(() => setSecret(null), 3200);
    }
    wake.current();
  };
  const remove = () => {
    bodies.current.pop();
    typed.current = typed.current.slice(0, -1);
    resize();
    setCount(bodies.current.length);
    wake.current();
  };

  const at = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const p = at(e);
    idle.current = 0;
    if (e.pointerType === 'mouse') {
      e.preventDefault(); // or the press takes the focus away again
      input.current?.focus({ preventScroll: true });
    }
    const b = [...bodies.current].reverse().find(l => contains(l, p.x, p.y));
    if (b) {
      const c = Math.cos(-b.turn);
      const s = Math.sin(-b.turn);
      pull.current = { body: b, dx: (p.x - b.x) * c - (p.y - b.y) * s, dy: (p.x - b.x) * s + (p.y - b.y) * c, ...p };
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.holding = '';
    } else blow(p.x, p.y);
    wake.current();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = at(e);
    if (pull.current) {
      idle.current = 0;
      Object.assign(pull.current, p);
    } else if (e.pointerType === 'mouse')
      e.currentTarget.toggleAttribute(
        'data-over',
        bodies.current.some(b => contains(b, p.x, p.y))
      );
  };
  const letGo = () => {
    pull.current = null;
    delete box.current?.dataset.holding;
  };

  const choose = (next: Way) => {
    idle.current = 0;
    setWay(next);
    if (next === 'none')
      bodies.current.forEach(b => {
        b.vx += (Math.random() - 0.5) * 260;
        b.vy += (Math.random() - 0.5) * 260;
        b.vt += (Math.random() - 0.5) * 3;
      });
  };

  return (
    <Tile
      area='type'
      title='A typeface I drew'
      note={secret ? <b>{secret}</b> : 'Espacio Ideal, 2025. Type to drop letters, then throw them.'}
    >
      <div className='about-ways' role='group' aria-label='Gravity'>
        <span aria-hidden>Gravity</span>
        {(Object.keys(WAYS) as Way[]).map(name => (
          <button
            key={name}
            type='button'
            aria-label={NAMES[name]}
            title={NAMES[name]}
            aria-pressed={name === way}
            onClick={() => choose(name)}
          >
            <svg viewBox='0 0 16 16' aria-hidden style={{ rotate: `${WAYS[name].turn}deg` }}>
              {name === 'none' ? <circle cx='8' cy='8' r='4' /> : <path d='M8 13L3 7H13ZM7 3H9V8H7Z' />}
            </svg>
          </button>
        ))}
        <button type='button' data-word onClick={() => blow(w * Math.random(), h * 0.9, 1.1)}>
          Shake
        </button>
        <button
          type='button'
          data-word
          disabled={!count}
          onClick={() => {
            bodies.current = [];
            force.current = 1;
            setCount(0);
            wake.current();
          }}
        >
          Empty
        </button>
      </div>
      <div
        ref={box}
        className='about-fill'
        onPointerEnter={e => {
          // Just start typing. Only when nothing else on the page is being used.
          const busy = document.activeElement;
          if (e.pointerType === 'mouse' && (!busy || busy === document.body || busy.closest('.about-type')))
            input.current?.focus({ preventScroll: true });
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onPointerLeave={e => {
          if (e.pointerType === 'mouse' && !pull.current) input.current?.blur();
        }}
      >
        <canvas ref={canvas} aria-hidden />
        <input
          ref={input}
          value=''
          aria-label='Drop letters of the typeface'
          spellCheck={false}
          autoComplete='off'
          onKeyDown={(e: KeyboardEvent) => {
            if (e.key !== 'Backspace') return;
            e.preventDefault();
            remove();
          }}
          onChange={e => [...e.target.value.toUpperCase()].forEach(c => /[A-Z]/.test(c) && add(c))}
        />
      </div>
      <div ref={keys} className='about-keys' role='group' aria-label='Letters'>
        {ALPHABET.map(a => (
          <button key={a} type='button' aria-label={`Drop ${a}`} data-key={a} onClick={() => add(a)}>
            {a}
          </button>
        ))}
        <button type='button' aria-label='Take the last letter out' data-remove onClick={remove}>
          <svg viewBox='0 0 18 12' aria-hidden>
            <path d='M6 0H18V12H6L0 6Z' />
          </svg>
        </button>
      </div>
    </Tile>
  );
});
