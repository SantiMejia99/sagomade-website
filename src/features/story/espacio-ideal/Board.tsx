import { useRef, useState, type PointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import { usePlays } from '../hooks';
import Letter from './Letter';

const LETTERS = [...'ACTOILJEX'];
/** The lines a letter is measured by: their height on the card, and that of their name. From the design, in its px. */
const LINES = [
  ['Ascender', 39.5, 28.5],
  ['Cap Height', 64.5, 75.5],
  ['x-height', 92.5, 103.5],
  ['Baseline', 218.5, 207.5],
  ['Descender', 258.5, 247.5],
] as const;
const CARD = { w: 264, h: 279 };
/** Where each letter starts on its card. */
const LEFT: Record<string, number> = {
  A: 42.5,
  C: 73.5,
  T: 50.5,
  O: 49.5,
  I: 86.5,
  L: 45.5,
  J: 50.5,
  E: 50.5,
  X: 42.5,
};

/** The architect's drawing, and the letters drawn from it. A light follows the pointer over the drawing. */
export default function Board() {
  const board = useRef<HTMLDivElement>(null);
  const [plays, play] = usePlays(board, LETTERS.length, 2800);
  const seen = plays[0] > 0;
  const [mode, setMode] = useState<'dark' | 'light'>('dark');

  const moveLight = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - box.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - box.top}px`);
  };

  return (
    <>
      <div ref={board} className='ei-board' data-mode={mode} data-seen={seen || undefined}>
        <div className='ei-card ei-sketch' onPointerEnter={moveLight} onPointerMove={moveLight}>
          <img
            src='/projects/espacio-ideal-typeface/espacio-sketch.webp'
            width={1571}
            height={1118}
            loading='lazy'
            alt='The architect’s hand-drawn study: a wall of shelves above a desk and drawers, with handwritten notes'
          />
          <img
            className='ei-lit'
            src='/projects/espacio-ideal-typeface/espacio-sketch.webp'
            width={1571}
            height={1118}
            loading='lazy'
            alt=''
          />
        </div>
        {LETTERS.map((char, i) => (
          <div key={char} className='ei-card ei-glyph' onPointerEnter={() => play(i)}>
            <svg viewBox={`0 0 ${CARD.w} ${CARD.h}`} aria-hidden='true'>
              {LINES.map(([name, y], n) => (
                <line key={name} x1='19' x2='245.5' y1={y} y2={y} style={{ transitionDelay: `${i * 60 + n * 90}ms` }} />
              ))}
            </svg>
            {LINES.map(([name, , y]) => (
              <span key={name} aria-hidden='true' style={{ top: `${(y / CARD.h) * 100}%` }}>
                {name}
              </span>
            ))}
            <div className='ei-glyph-letter' style={{ left: `${(LEFT[char] / CARD.w) * 100}%` }}>
              <Letter char={char} play={plays[i]} delay={500 + i * 130} />
            </div>
          </div>
        ))}
      </div>
      <figcaption className='ei-caption'>
        <span>A drawing from the archive, and nine of the letters built from its logic.</span>
        <span className='ei-modes' role='group' aria-label='Color mode'>
          {(['dark', 'light'] as const).map(name => (
            <Button
              key={name}
              variant={mode === name ? 'default' : 'ghost'}
              size='sm'
              aria-pressed={mode === name}
              onClick={() => setMode(name)}
              className={`h-6 px-3 text-xs transition-all duration-200 ${mode === name ? 'bg-white text-black hover:bg-white/90' : 'hover:bg-white hover:text-black'}`}
            >
              {name === 'dark' ? 'Dark' : 'Light'}
            </Button>
          ))}
        </span>
      </figcaption>
    </>
  );
}
