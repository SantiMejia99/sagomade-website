import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { moveFocus, pointing, useSize } from './hooks';
import Tile from './Tile';

const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
/** How long a tapped letter stays after the finger is gone. */
const TAPPED_MS = 900;

/** His own typeface: type a word, or point at a letter to see it full size. */
export default memo(function Typeface() {
  const [text, setText] = useState('SAGO MADE');
  const [letter, setLetter] = useState<string | null>(null);
  const [stop, setStop] = useState(0);
  const [ref, { w, h }] = useSize<HTMLDivElement>();

  // The word is as large as fits, measured on a hidden copy at 100 px.
  const ruler = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(60);
  const [fontReady, setFontReady] = useState(false);
  // Letters in another font have other widths, so they would move when this one arrives.
  const visibility = fontReady ? undefined : 'hidden';
  useEffect(() => {
    let gone = false;
    const ready = () => !gone && setFontReady(true);
    document.fonts.load("100px 'Espacio Ideal'").then(ready, ready);
    return () => {
      gone = true;
    };
  }, []);
  useLayoutEffect(() => {
    setSize(Math.max(18, Math.min((w / (ruler.current!.offsetWidth || 1)) * 98, h * 0.94)));
  }, [text, w, h, fontReady]);

  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (next: string | null) => {
    clearTimeout(timer.current);
    setLetter(next);
  };

  return (
    <Tile area='type' title='A typeface I drew' note='Espacio Ideal, 2025. Type a word or point at a letter.'>
      <div ref={ref} className='about-fill'>
        <input
          value={text}
          aria-label='Try the typeface'
          maxLength={14}
          spellCheck={false}
          autoComplete='off'
          style={{ fontSize: size, opacity: letter ? 0 : 1, visibility }}
          onFocus={e => e.currentTarget.select()}
          onChange={e => setText(e.target.value.replace(/[^a-z ]/gi, ''))}
        />
        {letter && (
          <span className='about-letter' style={{ fontSize: h }} aria-hidden>
            {letter}
          </span>
        )}
        <span ref={ruler} className='about-ruler' aria-hidden>
          {text.toUpperCase() || 'A'}
        </span>
      </div>
      <div
        className='about-alphabet'
        style={{ visibility }}
        role='group'
        aria-label='Letters'
        onKeyDown={moveFocus}
        {...pointing(n => show(ALPHABET[n]))}
        onPointerLeave={e => {
          if (e.pointerType === 'mouse') show(null);
          else timer.current = window.setTimeout(() => setLetter(null), TAPPED_MS);
        }}
        onBlur={() => show(null)}
      >
        {ALPHABET.map((a, n) => (
          <button
            key={a}
            type='button'
            aria-label={`Letter ${a}`}
            tabIndex={n === stop ? 0 : -1}
            data-n={n}
            data-at={a === letter || undefined}
            onFocus={e => {
              setStop(n);
              if (e.currentTarget.matches(':focus-visible')) show(a);
            }}
          >
            {a}
          </button>
        ))}
      </div>
    </Tile>
  );
});
