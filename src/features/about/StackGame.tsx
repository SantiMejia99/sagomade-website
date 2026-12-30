import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { layers, products } from './builds';
import { prefersStill, useSize } from './hooks';
import Tile from './Tile';
import { clean, useLoop } from './useLoop';

type Brick = { x: number; w: number; name: string };
type Scrap = Brick & { y: number; vx: number; vy: number; turn: number; vt: number };
const CLOSE = 7;

/** His stack, as a tower: every press drops the next tool on the last one. It builds itself until somebody presses. */
export default memo(function StackGame() {
  const [box, { w, h }] = useSize<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mine, setMine] = useState(false);
  const [height, setHeight] = useState(0);
  const [best, setBest] = useState(0);
  const [top, setTop] = useState<string | null>(null);
  const tall = Math.max(24, Math.min(40, h / 6.5));

  const s = useRef({
    bricks: [] as Brick[],
    scraps: [] as Scrap[],
    time: 0,
    camera: 0,
    drop: 0,
    flash: 0,
    streak: 0,
    over: 0,
    aim: 0,
    idle: 0,
  });
  const first = Math.min(w * 0.52, 340);
  const reset = useCallback(() => {
    Object.assign(s.current, {
      bricks: [{ x: w / 2, w: first, name: layers[0] }],
      over: 0,
      streak: 0,
      time: 0,
      aim: (Math.random() - 0.5) * 16,
    });
    setHeight(1);
    setTop(layers[0]);
  }, [w, first]);
  useEffect(() => {
    if (w && h) reset();
  }, [w, h, reset]);

  const moving = () => {
    const g = s.current;
    const last = g.bricks[g.bricks.length - 1];
    const n = g.bricks.length;
    const speed = 1.5 + Math.min(1.6, n * 0.07);
    const reach = w / 2 - last.w / 2 + last.w * 0.35;
    return {
      x: w / 2 + Math.sin(g.time * speed + (n % 2 ? 0 : Math.PI)) * reach,
      w: last.w,
      name: layers[n % layers.length],
    };
  };

  const press = () => {
    const g = s.current;
    if (g.over || !g.bricks.length) return;
    const last = g.bricks[g.bricks.length - 1];
    const next = moving();
    const off = next.x - last.x;
    const y = g.bricks.length;
    if (Math.abs(off) >= next.w) {
      // Missed: the brick falls past, and the tower after it.
      g.scraps.push({ ...next, y, vx: off > 0 ? 60 : -60, vy: 0, turn: 0, vt: off > 0 ? 3 : -3 });
      g.over = 0.001;
      return;
    }
    if (Math.abs(off) < CLOSE) {
      g.streak++;
      g.flash = 1;
      // Three in a row, and the tower gets some of its width back.
      g.bricks.push({ ...next, x: last.x, w: Math.min(first, next.w + (g.streak >= 3 ? 22 : 0)) });
    } else {
      g.streak = 0;
      const keep = next.w - Math.abs(off);
      const x = last.x + off / 2;
      const cut = Math.abs(off);
      g.bricks.push({ x, w: keep, name: next.name });
      g.scraps.push({
        x: x + Math.sign(off) * (keep / 2 + cut / 2),
        w: cut,
        name: '',
        y,
        vx: Math.sign(off) * 70,
        vy: -40,
        turn: 0,
        vt: Math.sign(off) * 4,
      });
    }
    g.drop = 1;
    g.time = -Math.PI / 2 / 2;
    g.aim = (Math.random() - 0.5) * 22;
    setHeight(g.bricks.length);
    setTop(next.name);
  };
  const act = () => {
    s.current.idle = 0;
    if (!mine) setMine(true);
    // The tower goes on from where it is. With reduced motion the first press only sets it going.
    if (mine || !prefersStill()) press();
  };

  const wake = useLoop(box, (seconds, still) => {
    const g = s.current;
    if (!canvas.current || !w || !g.bricks.length) return;
    const resting = still && !mine;
    if (!resting) g.time += seconds;
    g.idle += seconds;
    if (mine && g.idle > 12) setMine(false);
    if (resting && g.bricks.length < 5)
      for (let i = 1; i < 5; i++) g.bricks.push({ x: w / 2, w: first, name: layers[i] });
    if (
      !mine &&
      !resting &&
      !g.over &&
      g.time > 0.5 &&
      Math.abs(moving().x - g.bricks[g.bricks.length - 1].x - g.aim) < 5
    )
      press();
    if (g.over) {
      g.over += seconds;
      if (g.over > 0.25 && g.over - seconds <= 0.25) {
        setBest(b => (mine ? Math.max(b, g.bricks.length) : b));
        g.bricks.splice(1).forEach((b, i) =>
          g.scraps.push({
            ...b,
            y: i + 1,
            vx: (Math.random() - 0.5) * 320,
            vy: -120 - Math.random() * 160,
            turn: 0,
            vt: (Math.random() - 0.5) * 7,
          })
        );
      }
      if (g.over > 1.7) reset();
    }
    const n = g.bricks.length;
    const lift = Math.max(0, (n + 1.6) * tall - h);
    g.camera += (lift - g.camera) * Math.min(1, seconds * 6);
    g.drop = Math.max(0, g.drop - seconds * 6);
    g.flash = Math.max(0, g.flash - seconds * 2.5);

    const ctx = clean(canvas.current, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const font = getComputedStyle(canvas.current).fontFamily;
    const brick = (b: Brick, n: number, x: number, y: number, turn = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.fillStyle = '#fff';
      const high = tall - 3;
      if (n % 2) for (let k = 0; k < high; k += 4) ctx.fillRect(-b.w / 2, -high / 2 + k, b.w, 1.5);
      else ctx.fillRect(-b.w / 2, -high / 2, b.w, high);
      if (b.name) {
        ctx.font = `${Math.min(16, tall * 0.44)}px ${font}`;
        const wide = ctx.measureText(b.name).width;
        if (wide + 20 < b.w) {
          if (n % 2) {
            ctx.fillStyle = '#191919';
            ctx.fillRect(-wide / 2 - 8, -high / 2, wide + 16, high);
          }
          ctx.fillStyle = n % 2 ? '#fff' : '#191919';
          ctx.fillText(b.name, 0, 1);
        }
      }
      ctx.restore();
    };
    const level = (i: number) => h - (i + 0.5) * tall + g.camera;
    g.bricks.forEach((b, i) => {
      const y = level(i);
      if (y < h + tall) brick(b, i, b.x, y - (i === n - 1 ? g.drop * tall * 0.5 : 0));
    });
    if (g.flash > 0) {
      const b = g.bricks[n - 1];
      ctx.strokeStyle = `rgb(255 255 255 / ${g.flash})`;
      ctx.lineWidth = 1.5;
      const grow = (1 - g.flash) * 22;
      ctx.strokeRect(b.x - b.w / 2 - grow, level(n - 1) - tall / 2 - grow, b.w + grow * 2, tall + grow * 2);
    }
    if (!g.over && !resting) {
      const m = moving();
      brick(m, n, m.x, level(n) - 6);
    }
    g.scraps = g.scraps.filter(c => {
      c.vy += 1500 * seconds;
      c.x += c.vx * seconds;
      c.y -= (c.vy * seconds) / tall;
      c.turn += c.vt * seconds;
      brick(c, 0, c.x, level(c.y), c.turn);
      return level(c.y) < h + 120;
    });
    if (resting) return false;
  });
  useEffect(() => wake.current(), [wake, mine, w, h]);

  const users = products.filter(p => top && p.stack.includes(top));
  return (
    <Tile
      area='stack'
      title='Code toolbox'
      note={
        <>
          <b>{top}</b> {users.map(p => p.name).join(', ')}
        </>
      }
    >
      <span className='about-count' aria-hidden>
        {mine ? `${height} high${best > 1 ? `, best ${best}` : ''}` : prefersStill() ? '' : 'Press to stack'}
      </span>
      <button
        type='button'
        aria-label={`Stack the next tool. ${height} high.`}
        className='about-tower'
        onPointerDown={act}
        onClick={e => e.detail === 0 && act()} // Enter and Space
      >
        <span ref={box}>
          <canvas ref={canvas} aria-hidden />
        </span>
      </button>
    </Tile>
  );
});
