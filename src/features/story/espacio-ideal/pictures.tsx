import './scenes.css';
import type { CSSProperties, ReactNode } from 'react';
import type { Move, Picture, Pictures } from '../Telling';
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
  // One half against the other, on a point.
  balance: (
    <div className='sc-balance'>
      <Glyph char='O' />
      <span />
    </div>
  ),
  // Its lines from a hair to as thick as they can be.
  contrast: <Glyph char='E' className='sc-letter sc-contrast' />,
  // What every letter is made of.
  geometry: (
    <svg className='sc-shapes' viewBox='0 0 340 100' fill='none'>
      <circle cx='50' cy='50' r='46' pathLength={1} />
      <path d='M170 6 L220 94 H120 Z' pathLength={1} />
      <path d='M246 6 H334 V94 H246 Z' pathLength={1} />
    </svg>
  ),
  // The letter is what is left when the rest is filled.
  negative: (
    <div className='sc-negative'>
      <Glyph char='R' />
    </div>
  ),
  // Everybody's letters, one after the other.
  generic: (
    <div className='sc-generic'>
      <span>Aa</span>
      <span>Aa</span>
      <span>Aa</span>
    </div>
  ),
  // Lines that run through each other, as on the drawing.
  crossing: (
    <svg className='sc-crossing' viewBox='0 0 200 130' fill='none'>
      {[0, 1, 2, 3, 4, 5].map(i => (
        <path key={i} d={`M${6 + i * 24} 130 L${62 + i * 24} 0`} pathLength={1} style={{ '--i': i } as CSSProperties} />
      ))}
      {[0, 1, 2, 3].map(i => (
        <path key={i} d={`M0 ${22 + i * 28} H200`} pathLength={1} style={{ '--i': i + 6 } as CSSProperties} />
      ))}
    </svg>
  ),
  // Line after line, each as thin as the last.
  fine: <Glyph char='G' className='sc-letter sc-fine' />,
} satisfies Record<string, ReactNode>;

const picture = (name: keyof typeof SCENE, move: Move): Picture => ({
  move,
  show: <div className={`sc sc-in-${name}`}>{SCENE[name]}</div>,
});

/** Which phrases of which text have a picture. A phrase is written as it stands in projectData.json. */
export const IN_OVERVIEW: Pictures = {
  rhythm: picture('rhythm', 'wave'),
  proportion: picture('measure', 'stretch'),
  balance: picture('balance', 'tip'),
  'hand-drawn gestures': picture('initiative', 'shake'),
  contrast: picture('contrast', 'heavy'),
  geometry: picture('geometry', 'settle'),
  'negative space': picture('negative', 'flip'),
  'new logo': picture('signature', 'type'),
};
export const IN_VISION: Pictures = {
  'generic typographic voice': picture('generic', 'type'),
  'hand-rendered architectural sketches': picture('hand', 'shake'),
  'all-caps display typeface': picture('capitals', 'light'),
  'print materials': picture('constitution', 'wave'),
};
export const IN_RESEARCH: Pictures = {
  'lines intersected': picture('crossing', 'settle'),
  'generic fonts': picture('generic', 'type'),
  'visual cadence': picture('feel', 'stretch'),
  'mathematical perfection': picture('measure', 'type'),
};
export const IN_SOLUTION: Pictures = {
  'all-caps display system': picture('capitals', 'light'),
  'Visual DNA': picture('rhythm', 'wave'),
  'hand-rendered sketches': picture('initiative', 'shake'),
  'fine-line precision': picture('fine', 'type'),
  'environmental office signage': picture('statement', 'wave'),
};
export const IN_IMPACT: Pictures = {
  'proprietary visual signature': picture('signature', 'type'),
  'Statement Piece': picture('statement', 'wave'),
  'market-ready OTF asset': picture('tools', 'settle'),
};
/** The longer tellings, whose phrases are the ones he set in bold. */
export const IN_DEEP_DIVES: Pictures = {
  'Architect’s Hand': picture('hand', 'shake'),
  "Architect's Hand": picture('hand', 'shake'),
  'Visual Signature': picture('signature', 'type'),
  rhythm: picture('rhythm', 'wave'),
  'living grid system': picture('grid', 'settle'),
  'Total Alignment': picture('aligned', 'settle'),
  'FontForge and Adobe Illustrator': picture('tools', 'type'),
  'visual cadence (the feel)': picture('feel', 'stretch'),
  'mathematical precision (the measure)': picture('measure', 'type'),
  'Statement Piece': picture('statement', 'wave'),
  'all-caps system': picture('capitals', 'light'),
  'Proactive Initiative': picture('initiative', 'shake'),
  'Visual Constitution': picture('constitution', 'wave'),
};
