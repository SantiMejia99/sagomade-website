import './scenes.css';
import type { CSSProperties, ReactNode } from 'react';
import { prefersStill } from '@/features/about/hooks';
import type { Move, Picture, Pictures } from '../Telling';
import Glyph, { LINE, SHAPES, TALL, TOP, topOf } from './Glyph';
import Word from './Word';

const FOLDER = '/projects/espacio-ideal-typeface';
const ALPHABET = Object.keys(SHAPES).sort();
const at = (i: number) => ({ '--i': i }) as CSSProperties;

/** The corners of a drawing: every point its commands lead to. */
const cornersOf = (d: string) =>
  [...d.matchAll(/([MLHVC])([^MLHVCZ]*)/g)].reduce<[number, number][]>((points, [, command, rest]) => {
    const numbers = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    const [x, y] = points[points.length - 1] ?? [0, 0];
    if (command === 'H') return [...points, [numbers[numbers.length - 1], y]];
    if (command === 'V') return [...points, [x, numbers[numbers.length - 1]]];
    return [...points, [numbers[numbers.length - 2], numbers[numbers.length - 1]]];
  }, []);

const box = (char: string) => `-60 ${TOP - 60} ${SHAPES[char].w + 120} ${TALL + 120}`;
const whole = (char: string) => SHAPES[char].solid + SHAPES[char].stripes.join('');

/** A letter between the two lines it is drawn on. */
const drawn = (char: string, name: string) => (
  <div className={`sc-drawn sc-${name}`}>
    <Glyph char={char} />
  </div>
);
const photo = (file: string, place?: string) => (
  <img className='sc-photo' src={`${FOLDER}/${file}-800.webp`} alt='' style={{ objectPosition: place }} />
);
const SKETCH = <img src={`${FOLDER}/espacio-sketch.webp`} alt='' />;

/** An outline as a quick hand draws it, which then finds its exact line. */
function Loose() {
  return (
    <svg className='sc-path' viewBox={box('A')} fill='none'>
      <filter id='sc-loose' x='-10%' y='-10%' width='120%' height='120%'>
        <feTurbulence type='fractalNoise' baseFrequency='0.006' numOctaves={2} seed={3}>
          {!prefersStill() && (
            <animate attributeName='seed' values='3;8;5;9' calcMode='discrete' dur='0.6s' repeatCount='indefinite' />
          )}
        </feTurbulence>
        <feDisplacementMap in='SourceGraphic' scale={0} xChannelSelector='R' yChannelSelector='G'>
          {!prefersStill() && (
            <animate
              attributeName='scale'
              values='85;85;0;0;85'
              keyTimes='0;0.3;0.6;0.92;1'
              calcMode='spline'
              keySplines='0 0 1 1;0.5 0 0.1 1;0 0 1 1;0.5 0 0.5 1'
              dur='4.4s'
              repeatCount='indefinite'
            />
          )}
        </feDisplacementMap>
      </filter>
      <g filter='url(#sc-loose)'>
        <path d={SHAPES.A.solid} strokeWidth='9' />
        {SHAPES.A.stripes.map(d => (
          <path key={d} d={d} strokeWidth='4' />
        ))}
      </g>
    </svg>
  );
}

/** Where the lines of a drawing meet, on a stage of 252 by 168. */
const LEVELS = [30, 57, 84, 111, 138];
const SLANTS = [0, 1, 2, 3, 4, 5].map(i => (y: number) => 2 + i * 38 + (168 - y) * 0.36);

const SCENE = {
  hand: (
    <div className='sc-hand'>
      {SKETCH}
      {SKETCH}
    </div>
  ),
  letter: (
    <div className='sc-drawn sc-letter'>
      {SKETCH}
      <Glyph char='K' />
    </div>
  ),
  loose: <Loose />,
  signature: (
    <div className='sc-signature'>
      <Word text='ESPACIO' />
      <Word text='IDEAL' />
    </div>
  ),
  rhythm: drawn('U', 'rhythm'),
  contrast: drawn('E', 'contrast'),
  dna: drawn('A', 'dna'),
  fine: drawn('S', 'fine'),
  grid: (
    <div className='sc-drawn sc-grid'>
      <Glyph char='A' />
    </div>
  ),
  negative: drawn('R', 'negative'),
  // Every letter of the alphabet on the same lines.
  template: (
    <div className='sc-drawn sc-template'>
      {ALPHABET.map((char, i) => (
        <Glyph key={char} char={char} style={at(i)} />
      ))}
    </div>
  ),
  // The letter and its outline, until they are one.
  aligned: (
    <svg className='sc-path sc-aligned' viewBox={box('X')} fill='none'>
      <path d={whole('X')} />
      <path d={whole('X')} />
    </svg>
  ),
  // As it looks in the drawing tools: a path and its points.
  tools: (
    <svg className='sc-path sc-tools' viewBox={box('G')} fill='none'>
      <path d={SHAPES.G.solid} pathLength={1} />
      {SHAPES.G.stripes.map((d, i) => (
        <path key={d} d={d} style={at(i)} />
      ))}
      {cornersOf(SHAPES.G.solid).map(([x, y], i) => (
        <rect key={i} x={x - 18} y={y - 18} width='36' height='36' style={at(i)} />
      ))}
    </svg>
  ),
  proportion: (
    <div className='sc-measure'>
      <Glyph char='T' />
      <span>{SHAPES.T.w}</span>
      <span>{TALL}</span>
    </div>
  ),
  // The stem of the T from close by, with the height of every line marked.
  steps: (
    <svg className='sc-steps' viewBox='120 -150 540 360' fill='#fff'>
      <path d={SHAPES.T.solid} />
      {SHAPES.T.stripes.map((d, i) => (
        <g key={d} style={at(i)}>
          <path d={d} />
          <path d={`M170 ${topOf(d)}H220V${topOf(d) + LINE / 2}H170Z`} />
        </g>
      ))}
    </svg>
  ),
  // One half against the other, on a point.
  balance: (
    <div className='sc-balance'>
      <Glyph char='O' />
      <span />
    </div>
  ),
  // What the letters are made of.
  geometry: (
    <div className='sc-shapes'>
      {[
        ['O', 'M50 2a48 48 0 1 1 0 96a48 48 0 1 1 0-96Z'],
        ['A', 'M50 2L98 98H2Z'],
        ['I', 'M2 2H98V98H2Z'],
      ].map(([char, d], i) => (
        <div key={char} style={at(i)}>
          <svg viewBox='0 0 100 100' fill='none'>
            <path d={d} pathLength={1} />
          </svg>
          <Glyph char={char} />
        </div>
      ))}
    </div>
  ),
  capitals: (
    <div className='sc-capitals'>
      {ALPHABET.map((char, i) => (
        <Glyph key={char} char={char} style={at(i)} />
      ))}
    </div>
  ),
  // The name in everybody's letters, one after the other.
  generic: (
    <div className='sc-generic'>
      <span>Espacio Ideal</span>
      <span>Espacio Ideal</span>
      <span>Espacio Ideal</span>
    </div>
  ),
  // Three that anybody can have, and the one that nobody else has.
  four: (
    <div className='sc-four'>
      <span>A</span>
      <span>A</span>
      <span>A</span>
      <Glyph char='A' />
    </div>
  ),
  cadence: (
    <div className='sc-cadence'>
      <Word text='IDEAL' />
    </div>
  ),
  crossing: (
    <svg className='sc-crossing' viewBox='0 0 252 168' fill='none'>
      {SLANTS.map((x, i) => (
        <path key={i} d={`M${x(168)} 168L${x(0)} 0`} pathLength={1} style={at(i)} />
      ))}
      {LEVELS.map((y, i) => (
        <path key={y} d={`M0 ${y}H252`} pathLength={1} style={at(i + 3)} />
      ))}
      {LEVELS.flatMap((y, n) =>
        SLANTS.map((x, i) => <circle key={`${y}${i}`} cx={x(y)} cy={y} r='3' style={at(n + i)} />)
      )}
    </svg>
  ),
  big: (
    <div className='sc-big'>
      <Word text='ESPACIOIDEAL' />
      <Word text='ESPACIOIDEAL' />
    </div>
  ),
  letterhead: photo('espacio-typeface-1', '50% 30%'),
  poster: photo('espacio-typeface-4', '50% 40%'),
  signage: photo('espacio-typeface-7', '85% 50%'),
} satisfies Record<string, ReactNode>;

const picture = (name: keyof typeof SCENE, says: string, move?: Move): Picture => ({ show: SCENE[name], says, move });

const LOGO = picture('signature', 'The studio’s logo, in its own letters');
const SKETCHED = picture('hand', 'A page of the architect’s drawings', 'shake');
const CAPITALS = picture('capitals', '26 capitals, no lowercase', 'light');
const PATHS = picture('tools', 'A letter as a path and its points', 'settle');
const CADENCE = picture('cadence', 'The same word, lighter and heavier', 'heavy');
const STEPS = picture('steps', 'Line after line, one step apart', 'settle');
const BIG = picture('big', 'Letters made to be set big');
const SOLID_AND_LINES = picture('dna', 'One solid part, and one of lines');
const TO_LETTER = picture('letter', 'From the drawing to a letter', 'shake');
const RHYTHM = picture('rhythm', `${SHAPES.U.stripes.length} lines, one beat`, 'wave');

/** Which phrases of which text have a picture. A phrase is written as it stands in projectData.json. */
export const IN_OVERVIEW: Pictures = {
  rhythm: RHYTHM,
  proportion: picture('proportion', 'A little wider than it is tall', 'stretch'),
  balance: picture('balance', 'Half solid, half lines', 'tip'),
  'hand-drawn gestures': picture('loose', 'A loose line finds its exact place', 'shake'),
  contrast: picture('contrast', 'The same letter, from thin to thick', 'heavy'),
  geometry: picture('geometry', 'Circle, triangle, square', 'settle'),
  'negative space': picture('negative', 'What is left out draws the letter too', 'flip'),
  'new logo': LOGO,
};
export const IN_VISION: Pictures = {
  'generic typographic voice': picture('generic', 'The name in everyday fonts'),
  'hand-rendered architectural sketches': SKETCHED,
  'all-caps display typeface': CAPITALS,
  'print materials': picture('letterhead', 'The studio’s letterhead'),
};
export const IN_RESEARCH: Pictures = {
  'lines intersected': picture('crossing', 'Where the lines of a drawing meet'),
  'generic fonts': picture('four', 'Three you know, one you don’t'),
  'visual cadence': CADENCE,
  'mathematical perfection': STEPS,
};
export const IN_SOLUTION: Pictures = {
  'all-caps display system': picture('template', 'One set of rules, 26 letters', 'light'),
  'Visual DNA': SOLID_AND_LINES,
  'hand-rendered sketches': TO_LETTER,
  'fine-line precision': picture('fine', 'Still sharp from close by'),
  'environmental office signage': picture('signage', 'The logo as metal signage'),
};
export const IN_IMPACT: Pictures = {
  'proprietary visual signature': picture('poster', 'A poster in the studio’s own letters'),
  'Statement Piece': BIG,
  'market-ready OTF asset': PATHS,
};
/** The longer tellings, whose phrases are the ones he set in bold. */
export const IN_DEEP_DIVES: Pictures = {
  'Architect’s Hand': SKETCHED,
  "Architect's Hand": SKETCHED,
  'Visual Signature': LOGO,
  rhythm: RHYTHM,
  'living grid system': picture('grid', 'A letter on its grid', 'settle'),
  'Total Alignment': picture('aligned', 'The outline and the letter, until they match', 'settle'),
  'FontForge and Adobe Illustrator': PATHS,
  'visual cadence (the feel)': CADENCE,
  'mathematical precision (the measure)': STEPS,
  'Statement Piece': BIG,
  'all-caps system': CAPITALS,
  'Proactive Initiative': TO_LETTER,
  'Visual Constitution': SOLID_AND_LINES,
};
