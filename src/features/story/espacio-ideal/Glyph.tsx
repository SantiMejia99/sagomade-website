import { memo, type CSSProperties } from 'react';
import glyphs from './glyphs.json';

type Shape = { w: number; solid: string; stripes: string[] };

/** Where a drawing command starts, from the top of the letter down. */
export const topOf = (d: string) => Number(/^M-?[\d.]+,?(-?[\d.]+)/.exec(d)![1]);

/** Every letter of the font: one solid part and the lines beside it, from the top down. In thousandths of the type size. */
export const SHAPES: Record<string, Shape> = Object.fromEntries(
  Object.entries(glyphs).map(([char, { w, solid, stripes }]) => [
    char,
    { w, solid, stripes: [...stripes].sort((a, b) => topOf(a) - topOf(b)) },
  ])
);
export const TOP = -800;
export const TALL = 1000;
/** How thick the font draws a line. */
export const LINE = 7.5;

/**
 * A letter whose lines can be changed from any element around it (glyph.css): `--line` is how thick they are, 1 as in the
 * font; `--lines` how many of them are drawn, 0 to 1; `--gap` how far they stand from the solid part.
 */
export const GlyphPaths = memo(function GlyphPaths({ char }: { char: string }) {
  const { solid, stripes } = SHAPES[char];
  return (
    <g style={{ '--n': stripes.length } as CSSProperties}>
      <path className='eg-solid' d={solid} />
      {stripes.map((d, i) => (
        <path key={i} className='eg-line' d={d} style={{ '--i': i } as CSSProperties} />
      ))}
    </g>
  );
});

type GlyphProps = { char: string; className?: string; style?: CSSProperties };

export default memo(function Glyph({ char, className, style }: GlyphProps) {
  return (
    <svg
      className={className ? `eg ${className}` : 'eg'}
      viewBox={`0 ${TOP} ${SHAPES[char].w} ${TALL}`}
      fill='currentColor'
      style={style}
      aria-hidden='true'
    >
      <GlyphPaths char={char} />
    </svg>
  );
});
