import type { CSSProperties, ReactNode } from 'react';
import Glyph, { SHAPES, TALL, TOP } from './Glyph';
import Word from './Word';

const FOLDER = '/projects/espacio-ideal-typeface';
const ALPHABET = Object.keys(SHAPES).sort();

/** The corners of a drawing: every point its commands lead to. */
const cornersOf = (d: string) =>
  [...d.matchAll(/([MLHVC])([^MLHVCZ]*)/g)].reduce<[number, number][]>((points, [, command, rest]) => {
    const numbers = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    const [x, y] = points[points.length - 1] ?? [0, 0];
    if (command === 'H') return [...points, [numbers[numbers.length - 1], y]];
    if (command === 'V') return [...points, [x, numbers[numbers.length - 1]]];
    return [...points, [numbers[numbers.length - 2], numbers[numbers.length - 1]]];
  }, []);

const box = (char: string) => `-90 ${TOP - 90} ${SHAPES[char].w + 180} ${TALL + 180}`;

const SCENE = {
  // The drawing, with a light that goes over it as the hand did.
  hand: (
    <div className='sc-hand'>
      <img src={`${FOLDER}/espacio-sketch.webp`} alt='' />
      <img src={`${FOLDER}/espacio-sketch.webp`} alt='' />
    </div>
  ),
  // Somebody else's E, wiped away by their own.
  own: (
    <div className='sc-own'>
      <span>E</span>
      <Glyph char='E' />
    </div>
  ),
  signature: (
    <div className='sc-signature'>
      <Word text='ESPACIO' />
      <Word text='IDEAL' />
    </div>
  ),
  rhythm: <Glyph char='O' className='sc-letter sc-rhythm' />,
  grid: (
    <div className='sc-grid'>
      <Glyph char='A' />
    </div>
  ),
  // The letter and its outline, until they are one.
  aligned: (
    <svg className='sc-letter sc-aligned' viewBox={box('X')} fill='none'>
      <path d={SHAPES.X.solid + SHAPES.X.stripes.join('')} />
      <path d={SHAPES.X.solid + SHAPES.X.stripes.join('')} />
    </svg>
  ),
  // As it looks in the drawing tools: a path and its points.
  tools: (
    <svg className='sc-letter sc-tools' viewBox={box('G')} fill='none'>
      <path d={SHAPES.G.solid} pathLength={1} />
      {SHAPES.G.stripes.map((d, i) => (
        <path key={d} d={d} style={{ '--i': i } as CSSProperties} />
      ))}
      {cornersOf(SHAPES.G.solid).map(([x, y], i) => (
        <rect key={i} x={x - 15} y={y - 15} width='30' height='30' style={{ '--i': i } as CSSProperties} />
      ))}
    </svg>
  ),
  feel: <Glyph char='U' className='sc-letter sc-feel' />,
  measure: (
    <div className='sc-measure'>
      <Glyph char='T' />
      <span>{SHAPES.T.w}</span>
      <span>{TALL}</span>
    </div>
  ),
  statement: <img className='sc-photo' src={`${FOLDER}/espacio-typeface-7.webp`} alt='' />,
  capitals: (
    <div className='sc-capitals'>
      {ALPHABET.map((char, i) => (
        <Glyph key={char} char={char} style={{ '--at': i } as CSSProperties} />
      ))}
    </div>
  ),
  // From the drawing to a letter.
  initiative: (
    <div className='sc-initiative'>
      <img src={`${FOLDER}/espacio-sketch.webp`} alt='' />
      <Glyph char='K' />
    </div>
  ),
  constitution: <img className='sc-photo sc-slow' src={`${FOLDER}/espacio-typeface-1.webp`} alt='' />,
} satisfies Record<string, ReactNode>;

type SceneName = keyof typeof SCENE;

/** Which picture belongs to which marked words of the text. */
export const SCENES: Record<string, SceneName | undefined> = {
  'Architect’s Hand': 'hand',
  "Architect's Hand": 'hand',
  own: 'own',
  'Visual Signature': 'signature',
  rhythm: 'rhythm',
  'living grid system': 'grid',
  'Total Alignment': 'aligned',
  'FontForge and Adobe Illustrator': 'tools',
  'visual cadence (the feel)': 'feel',
  'mathematical precision (the measure)': 'measure',
  'Statement Piece': 'statement',
  'all-caps system': 'capitals',
  'Proactive Initiative': 'initiative',
  'Visual Constitution': 'constitution',
};

/** A small moving picture of one idea. */
export default function Scene({ name }: { name: SceneName }) {
  return (
    <div className='sc' aria-hidden='true'>
      {SCENE[name]}
    </div>
  );
}
