import './insights.css';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { prefersStill } from '@/features/about/hooks';
import { useInView } from '@/components/playground/use-in-view';
import { useSeen, within } from '../hooks';
import Telling from '../Telling';
import { GlyphPaths, SHAPES, TALL, topOf } from './Glyph';
import { IN_RESEARCH } from './pictures';
import Word from './Word';

/** How long each finding has the stage, until somebody points at one. */
const TURN = 7000;

/** The lines of the architect's drawing, traced: from x, y to x, y, in the px of the scan. */
const TRACED = [
  [866, 203, 1283, 12],
  [866, 203, 863, 855],
  [1283, 5, 1302, 690],
  [866, 222, 966, 247],
  [966, 247, 1288, 132],
  [966, 247, 963, 808],
  [893, 340, 1278, 232],
  [893, 340, 898, 448],
  [893, 340, 966, 362],
  [966, 362, 1278, 292],
  [895, 445, 1285, 398],
  [1275, 232, 1280, 400],
  [785, 632, 970, 622],
  [970, 622, 1305, 652],
  [785, 632, 1245, 705],
  [798, 672, 1245, 742],
  [1245, 705, 1305, 692],
  [1245, 700, 1250, 965],
  [1105, 760, 1245, 790],
  [1105, 760, 1103, 908],
  [1103, 908, 1255, 965],
  [1105, 815, 1240, 840],
  [863, 855, 963, 808],
  [963, 808, 1103, 846],
  [1318, 0, 1352, 1003],
  [658, 297, 866, 205],
  [658, 297, 653, 690],
  [272, 230, 658, 297],
  [243, 0, 272, 230],
  [272, 230, 240, 600],
  [380, 288, 640, 332],
  [380, 288, 355, 615],
  [640, 332, 638, 613],
  [355, 615, 638, 613],
  [185, 788, 748, 732],
  [185, 885, 750, 812],
  [190, 755, 187, 885],
  [748, 695, 746, 820],
  [345, 772, 340, 862],
  [490, 756, 487, 846],
  [622, 742, 620, 828],
  [748, 812, 863, 855],
] as const;

/** Where two of them meet, if they do; an end that stops just short still counts. */
function meeting([ax, ay, bx, by]: readonly number[], [cx, cy, dx, dy]: readonly number[]) {
  const [rx, ry, sx, sy] = [bx - ax, by - ay, dx - cx, dy - cy];
  const cross = rx * sy - ry * sx;
  if (Math.abs(cross) / (Math.hypot(rx, ry) * Math.hypot(sx, sy)) < 0.12) return [];
  const t = ((cx - ax) * sy - (cy - ay) * sx) / cross;
  const u = ((cx - ax) * ry - (cy - ay) * rx) / cross;
  const [slackT, slackU] = [10 / Math.hypot(rx, ry), 10 / Math.hypot(sx, sy)];
  const on = t > -slackT && t < 1 + slackT && u > -slackU && u < 1 + slackU;
  return on ? [[ax + t * rx, ay + t * ry]] : [];
}
const MEETINGS = TRACED.flatMap((a, i) => TRACED.slice(i + 1).flatMap(b => meeting(a, b))).filter(
  ([x, y], i, all) => all.findIndex(([px, py]) => Math.hypot(px - x, py - y) < 16) === i
);

const Structure = (
  <svg className='in-structure' viewBox='150 0 1250 1040' preserveAspectRatio='xMidYMid slice' fill='none'>
    <image href='/projects/espacio-ideal-typeface/espacio-sketch.webp' width='1571' height='1118' />
    {TRACED.map(([x, y, to, down], i) => (
      <path key={i} d={`M${x} ${y}L${to} ${down}`} pathLength={1} style={{ '--i': i } as CSSProperties} />
    ))}
    {MEETINGS.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r='7' style={{ '--i': i } as CSSProperties} />
    ))}
  </svg>
);

const OTHERS = [
  'Arial, Helvetica, sans-serif',
  "'Times New Roman', Times, serif",
  'Verdana, Geneva, sans-serif',
  null,
  'Georgia, serif',
  "'Courier New', Courier, monospace",
  "'Trebuchet MS', sans-serif",
];
/** A wall of names that all look like one another, and one that does not. */
const Market = (
  <div className='in-market'>
    {OTHERS.map((family, i) => (
      <div key={i} data-own={family ? undefined : true} style={{ '--i': i, fontFamily: family } as CSSProperties}>
        {[0, 1].map(half => (
          <span key={half}>
            {[0, 1, 2, 3].map(n =>
              family ? <b key={n}>Espacio Ideal</b> : <Word key={n} text={n % 2 ? 'IDEAL' : 'ESPACIO'} />
            )}
          </span>
        ))}
      </div>
    ))}
  </div>
);

const PAIR = { E: 0, I: SHAPES.E.w + 40 };
const PAIR_BOX = `-90 -900 ${PAIR.I + SHAPES.I.w + 180} ${TALL + 200}`;
/** The same two letters: as they are measured, and as they are seen. The line between follows the pointer. */
function Cadence() {
  const cut = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--cut', `${within((e.clientX - box.left) / box.width) * 100}%`);
  };
  return (
    <div
      className='in-cadence'
      onPointerMove={cut}
      onPointerDown={cut}
      onPointerLeave={e => e.pointerType === 'mouse' && e.currentTarget.style.removeProperty('--cut')}
    >
      <svg viewBox={PAIR_BOX} className='in-measured' fill='none'>
        {(['E', 'I'] as const).map(char => (
          <g key={char} transform={`translate(${PAIR[char]} 0)`}>
            <path d={SHAPES[char].solid} />
            {SHAPES[char].stripes.map(d => (
              <path key={d} d={d} />
            ))}
            {SHAPES[char].stripes.map(d => (
              <path key={d} className='in-level' d={`M${char === 'E' ? -50 : 0} ${topOf(d)}h${SHAPES[char].w + 50}`} />
            ))}
            <path className='in-size' d={`M0 240v40M0 260h${SHAPES[char].w}m0 -20v40`} />
            <text x={SHAPES[char].w / 2} y='236'>
              {SHAPES[char].w}
            </text>
          </g>
        ))}
      </svg>
      <svg viewBox={PAIR_BOX} className='in-felt' fill='currentColor'>
        {(['E', 'I'] as const).map(char => (
          <g key={char} transform={`translate(${PAIR[char]} 0)`}>
            <GlyphPaths char={char} />
          </g>
        ))}
      </svg>
      <span className='in-cut' />
      <span className='in-says'>How it’s measured</span>
      <span className='in-says'>How it feels</span>
    </div>
  );
}

const EVIDENCE: { label: string; show: ReactNode }[] = [
  {
    label: `The architect’s drawing of a desk and shelves, traced: ${TRACED.length} lines and where they meet`,
    show: Structure,
  },
  { label: 'The studio’s name in six everyday fonts, and once in its own letters', show: Market },
  { label: 'The letters E and I with their measures, and without', show: <Cadence /> },
];

/**
 * Three findings and what each was seen in. Side by side there is one stage, which shows the finding that is pointed at;
 * untouched, they take turns. On a small screen every finding has its own.
 */
export default function Insights({ texts }: { texts: string[] }) {
  const list = useRef<HTMLDivElement>(null);
  const near = useRef<HTMLDivElement>(null);
  const seen = useSeen(list);
  const inView = useInView(near, '-15% 0px');
  const [on, setOn] = useState(0);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!inView || touched || prefersStill()) return;
    const timer = setInterval(() => setOn(n => (n + 1) % EVIDENCE.length), TURN);
    return () => clearInterval(timer);
  }, [inView, touched]);

  const show = (i: number) => {
    setTouched(true);
    setOn(i);
  };

  return (
    <div ref={near}>
      <div
        ref={list}
        className='in'
        data-seen={seen || undefined}
        data-near={inView || undefined}
        data-turning={(inView && !touched) || undefined}
        style={{ '--turn': `${TURN}ms` } as CSSProperties}
      >
        {texts.map((text, i) => (
          <div key={i} className='in-finding' data-on={on === i || undefined}>
            <div
              className='in-words'
              onPointerEnter={e => e.pointerType === 'mouse' && show(i)}
              onPointerDown={() => show(i)}
              onFocus={() => show(i)}
            >
              <Telling texts={[text]} pictures={IN_RESEARCH} named />
            </div>
            <div className='in-stage' role='img' aria-label={EVIDENCE[i].label} onPointerEnter={() => setTouched(true)}>
              {EVIDENCE[i].show}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
