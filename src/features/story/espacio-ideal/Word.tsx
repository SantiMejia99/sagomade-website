import type { CSSProperties } from 'react';
import Glyph from './Glyph';

/** A word in the typeface. Its height is the font size of what it stands in. */
export default function Word({ text }: { text: string }) {
  return (
    <span className='ei-word' aria-hidden='true'>
      {[...text].map((char, i) => (
        <Glyph key={i} char={char} style={{ '--at': i } as CSSProperties} />
      ))}
    </span>
  );
}
