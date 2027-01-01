import { useEffect, useRef } from 'react';
import { prefersStill } from '@/features/about/hooks';
import glyphs from './glyphs.json';

type Glyph = { w: number; solid: string; stripes: string[] };
const GLYPHS: Record<string, Glyph> = glyphs;
export const ALPHABET = Object.keys(GLYPHS);

/** The letters stand on 0 and reach from here to here, in thousandths of the type size. */
const TOP = -800;
const TALL = 1000;
/** So many lines are laid as one: an alphabet has over six hundred. */
const TOGETHER = 4;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

type LetterProps = {
  char: string;
  /** The letter is put together again whenever this goes up. At 0 it is not there yet. */
  play: number;
  /** Before the first time, in ms. */
  delay?: number;
  className?: string;
};

/** A letter as it is drawn in the font: one solid part, and stripes that are laid a few at a time. */
export default function Letter({ char, play, delay = 0, className }: LetterProps) {
  const svg = useRef<SVGSVGElement>(null);
  const { w, solid, stripes } = GLYPHS[char];
  const bundles = Array.from({ length: Math.ceil(stripes.length / TOGETHER) }, (_, i) =>
    stripes.slice(i * TOGETHER, (i + 1) * TOGETHER).join('')
  );

  useEffect(() => {
    if (!play || prefersStill()) return;
    const wait = play === 1 ? delay : 0;
    const running = [...svg.current!.querySelectorAll('path')].map((path, i) =>
      path.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], {
        duration: i ? 420 : 620,
        delay: wait + (i ? 260 + (i / bundles.length) * 420 : 0),
        easing: EASE,
        fill: 'backwards',
      })
    );
    return () => running.forEach(animation => animation.cancel());
  }, [play, delay, bundles.length]);

  return (
    <svg
      ref={svg}
      className={className}
      viewBox={`0 ${TOP} ${w} ${TALL}`}
      fill='currentColor'
      aria-hidden='true'
      visibility={play ? undefined : 'hidden'}
    >
      <path className='ei-solid' d={solid} />
      {bundles.map((d, i) => (
        <path key={i} className='ei-stripe' d={d} />
      ))}
    </svg>
  );
}
