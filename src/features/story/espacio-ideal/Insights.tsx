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

/** The corners of the architect's drawing, in the px of the scan. Lines share them, so that every shape closes. */
const CORNERS = {
  // the room: ceiling, the two upright edges, the floor
  a: [243, 0],
  b: [272, 229],
  c: [658, 297],
  d: [866, 203],
  e: [1283, 0],
  f: [237, 703],
  g: [150, 205],
  // the window: frame, glass and the bar between
  ka: [379, 287],
  kb: [641, 332],
  kc: [638, 616],
  kd: [354, 618],
  la: [389, 301],
  lb: [626, 342],
  lc: [621, 603],
  ld: [368, 606],
  ma: [514, 322.6],
  mb: [506, 604.4],
  // the bench: the seat, its front and three divisions
  na: [189, 758],
  nb: [654, 680],
  nc: [745, 706],
  nd: [189, 787],
  ne: [746, 731],
  nf: [187, 884],
  ng: [747, 810],
  oa: [344, 771.4],
  ob: [341, 863.6],
  oc: [492, 756.5],
  od: [489, 844.1],
  oe: [622, 743.5],
  of: [620, 826.8],
  // the cupboard under the ceiling
  pa: [866, 222],
  pb: [966, 247],
  pc: [1287.1, 133],
  pd: [1284.4, 46],
  // the shelf
  qa: [893, 342],
  qb: [1290.2, 232],
  qc: [1295.4, 398],
  qd: [896, 443],
  qe: [966, 361],
  qf: [1292, 288],
  qg: [966, 434.3],
  qh: [966, 457],
  qi: [1296, 417],
  qj: [966, 321.8],
  // the desk
  ra: [797, 634],
  rb: [964, 623],
  rc: [1303.3, 650],
  rd: [1304.6, 692],
  re: [1244, 699],
  rf: [799, 671],
  rg: [1246, 742],
  rh: [1305.9, 734],
  ri: [864.5, 629.6],
  rj: [864, 681.3],
  rk: [961, 696.7],
  // the floor behind it
  sa: [863, 855],
  sb: [963, 808],
  sc: [1104, 847],
  // the drawers
  ta: [1104, 758],
  tb: [1243, 786],
  tc: [1251, 962],
  td: [1104, 908],
  te: [1175, 730.7],
  tf: [1307, 770],
  tg: [1312, 930],
  th: [1104, 816],
  ti: [1245.4, 840],
  // the side of the room
  ua: [1313.9, 987.5],
  ub: [1352, 1003],
  uc: [1313, 0],
  ud: [1400, 981],
} as const;
type Corner = keyof typeof CORNERS;
/** The shapes, each from corner to corner. */
const ROOM = [
  'a b f',
  'g b c d',
  'c nb',
  'ka kb kc kd ka',
  'la lb lc ld la',
  'ma mb',
  'na f nb nc na',
  'na nf ng nc',
  'nd ne',
  'oa ob',
  'oc od',
  'oe of',
  'd e ua',
  'd pa pd',
  'pa pb pc',
  'pa ri',
  'pb qj',
  'qh rb',
  'qa qb',
  'qa qd qc',
  'qa qe qf',
  'qe qg',
  'qd qh qi',
  'ra rb rc',
  'ra re rd',
  'ra rf rg rh',
  're rg',
  'rj sa',
  'rk sb',
  'ng sa sb sc',
  'ta tb tc td ta',
  'th ti',
  'ta te',
  'tb tf',
  'tc tg',
  'uc ub',
  'tc ub ud',
].map(shape => shape.split(' ') as Corner[]);
/** Line by line, in the order in which a hand would draw them. */
const TRACED = ROOM.flatMap(shape => shape.slice(1).map((to, i) => [shape[i], to] as const));
/** Where the drawing runs off the sheet nothing meets. */
const OPEN: Corner[] = ['a', 'e', 'g', 'uc', 'ud'];
const MEETINGS = (Object.keys(CORNERS) as Corner[]).filter(name => !OPEN.includes(name)).map(name => CORNERS[name]);

const Structure = (
  <svg className='in-structure' viewBox='150 0 1250 1040' preserveAspectRatio='xMidYMid slice' fill='none'>
    <image href='/projects/espacio-ideal-typeface/espacio-sketch.webp' width='1571' height='1118' />
    {TRACED.map(([from, to], i) => (
      <path key={i} d={`M${CORNERS[from]}L${CORNERS[to]}`} pathLength={1} style={{ '--i': i } as CSSProperties} />
    ))}
    {MEETINGS.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r='4.5' style={{ '--i': i } as CSSProperties} />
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
