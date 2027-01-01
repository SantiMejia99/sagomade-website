import { useEffect, useRef, useState, type ReactNode } from 'react';
import { prefersStill } from '@/features/about/hooks';
import { useInView } from '@/components/playground/use-in-view';
import { usePlays } from '../hooks';
import Glyph from './Glyph';
import Letter, { ALPHABET } from './Letter';

/** The label sits before the last five letters. */
const LABEL_AT = 21;
const NEXT = 2400;

/**
 * The whole typeface on its grid, and one letter of it large over the words: the one that is pointed at, or the next. A
 * letter of the grid turns white and is built again when it is pointed at.
 */
export default function Alphabet({ children }: { children: ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);
  const near = useRef<HTMLDivElement>(null);
  const [plays, play] = usePlays(grid, ALPHABET.length, 1900);
  const inView = useInView(near, '0px');
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!inView || held || prefersStill()) return;
    const timer = setInterval(() => setAt(n => (n + 1) % ALPHABET.length), NEXT);
    return () => clearInterval(timer);
  }, [inView, held]);

  const cells = ALPHABET.map((char, i) => (
    <div
      key={char}
      className='ei-cell'
      data-on={i === at || undefined}
      onPointerEnter={() => {
        play(i);
        setHeld(true);
        setAt(i);
      }}
    >
      <Letter char={char} play={plays[i]} delay={(i % 7) * 70 + Math.floor(i / 7) * 160} />
    </div>
  ));
  return (
    <div ref={near} className='so'>
      <div className='so-words'>
        <div className='so-large'>
          <Glyph key={at} char={ALPHABET[at]} />
        </div>
        {children}
      </div>
      <div
        ref={grid}
        className='ei-alphabet'
        role='img'
        aria-label='The 26 letters of the typeface, on their grid'
        onPointerLeave={() => setHeld(false)}
      >
        {cells.slice(0, LABEL_AT)}
        <div className='ei-cell ei-file'>ESPACIO IDEAL.OTF</div>
        {cells.slice(LABEL_AT)}
      </div>
    </div>
  );
}
