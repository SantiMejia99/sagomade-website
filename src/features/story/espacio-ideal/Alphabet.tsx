import { useRef } from 'react';
import { usePlays } from '../hooks';
import Letter, { ALPHABET } from './Letter';

/** The label sits before the last five letters. */
const LABEL_AT = 21;

/** The whole typeface on its grid. A letter turns white and is built again when it is pointed at. */
export default function Alphabet() {
  const grid = useRef<HTMLDivElement>(null);
  const [plays, play] = usePlays(grid, ALPHABET.length, 1900);
  const cells = ALPHABET.map((char, i) => (
    <div key={char} className='ei-cell' onPointerEnter={() => play(i)}>
      <Letter char={char} play={plays[i]} delay={(i % 7) * 70 + Math.floor(i / 7) * 160} />
    </div>
  ));
  return (
    <div ref={grid} className='ei-alphabet' role='img' aria-label='The 26 letters of the typeface, on their grid'>
      {cells.slice(0, LABEL_AT)}
      <div className='ei-cell ei-file'>ESPACIO IDEAL.OTF</div>
      {cells.slice(LABEL_AT)}
    </div>
  );
}
