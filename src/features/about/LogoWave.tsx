import { memo, useEffect, useId, useRef, type MouseEvent, type PointerEvent } from 'react';
import { prefersStill } from './hooks';
import Tile from './Tile';

const WIDTH = 94;
const HEIGHT = 24;
const STRIPE = 1.2;

/** The eight pieces of the logo: what cuts each one out, and the box its stripes fill. */
const PIECES = [
  { shape: 'M20 0V12H7.5A12.5 12 0 0 1 20 0Z', x: 7.5, w: 12.5, striped: true },
  { shape: 'M0 12.5H12.5A12.5 11.5 0 0 1 0 24Z', x: 0, w: 12.5, striped: false },
  { shape: 'M30 0V24H17Z', x: 17, w: 13, striped: false },
  { shape: 'M31 0L44 24H31Z', x: 31, w: 13, striped: true },
  { shape: 'M54.5 0A12 12 0 0 1 66.5 12H54.5V24A12 12 0 0 1 54.5 0Z', x: 42.5, w: 24, striped: false },
  { shape: 'M54.5 13H66.5V24H54.5Z', x: 54.5, w: 12, striped: true },
  { shape: 'M81 0V24A12 12 0 0 1 81 0Z', x: 69, w: 12, striped: false },
  { shape: 'M82 0A12 12 0 0 1 82 24Z', x: 82, w: 12, striped: true },
];
const STRIPES = Array.from({ length: HEIGHT / STRIPE }, (_, i) => i * STRIPE);

/** How tall a stripe is, from 0, the logo as it is, to 1, solid pieces opened and striped ones closed. */
const scale = (striped: boolean, amount: number) => `scaleY(${striped ? 0.5 + 0.65 * amount : 1.15 - 0.85 * amount})`;

type Point = { x: number; y: number };
const CENTRE: Point = { x: WIDTH / 2, y: HEIGHT / 2 };

/** Solid opens into stripes and stripes close around the pointer; a press sends the change through the whole logo. */
export default memo(function LogoWave() {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const place = (e: MouseEvent): Point => {
    const box = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * WIDTH, y: ((e.clientY - box.top) / box.height) * HEIGHT };
  };

  /** Drawn straight on the 160 stripes: React has nothing else to update here. */
  const draw = (from: Point, amount: (distance: number) => number) =>
    svg.current!.querySelectorAll<SVGRectElement>('rect').forEach(rect => {
      const distance = Math.hypot(Number(rect.dataset.x) - from.x, (Number(rect.dataset.y) - from.y) * 1.4);
      const t = Math.max(0, Math.min(1, amount(distance)));
      rect.style.transform = scale(rect.dataset.striped !== undefined, t);
    });

  // While a wave runs it draws every frame itself.
  const near = (from: Point) => {
    if (!frame.current) draw(from, d => 1.5 - d / 14);
  };
  const rest = () => {
    if (!frame.current) draw(CENTRE, () => 0);
  };
  const wave = (from: Point) => {
    if (prefersStill()) return near(from);
    cancelAnimationFrame(frame.current);
    const began = performance.now();
    const step = () => {
      const reach = (performance.now() - began) / 9;
      draw(from, d => 1.4 - Math.abs(d - reach) / 12);
      frame.current = reach < 125 ? requestAnimationFrame(step) : 0;
    };
    step();
  };

  return (
    <Tile area='logo'>
      <button
        type='button'
        className='about-fill'
        aria-label='Sago Made logo'
        onPointerMove={(e: PointerEvent) => near(place(e))}
        onPointerDown={e => wave(place(e))}
        onPointerLeave={rest}
        onFocus={e => e.currentTarget.matches(':focus-visible') && near(CENTRE)}
        onBlur={rest}
        onClick={e => e.detail === 0 && wave(CENTRE)} // Enter and Space: a pointer already sent its wave
      >
        <svg ref={svg} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden>
          <defs>
            {PIECES.map(({ shape }, i) => (
              <clipPath key={i} id={`${id}${i}`}>
                <path d={shape} />
              </clipPath>
            ))}
          </defs>
          {PIECES.map(({ x, w, striped }, i) => (
            <g key={i} clipPath={`url(#${id}${i})`}>
              {STRIPES.map(y => (
                <rect
                  key={y}
                  x={x}
                  y={y}
                  width={w}
                  height={STRIPE}
                  data-x={x + w / 2}
                  data-y={y}
                  data-striped={striped || undefined}
                  style={{ transform: scale(striped, 0) }}
                />
              ))}
            </g>
          ))}
        </svg>
      </button>
    </Tile>
  );
});
