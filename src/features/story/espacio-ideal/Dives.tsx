import './dives.css';
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { keyTarget } from '@/features/about/hooks';
import { useScrolled, within } from '../hooks';
import Glyph, { SHAPES } from './Glyph';
import Scene, { SCENES } from './Scenes';

const SKETCH = '/projects/espacio-ideal-typeface/espacio-sketch.webp';
const html = (text: string) => ({ __html: text });
const plain = (text: string) => text.replace(/<[^>]*>/g, '');

/** Where to look on the drawing: a point, as parts of its width and height, and how close. */
const VIEWS = [
  { x: 0.5, y: 0.5, zoom: 1 },
  { x: 0.67, y: 0.27, zoom: 2.1 },
  { x: 0.52, y: 0.17, zoom: 2.9 },
  { x: 0.7, y: 0.6, zoom: 2.3 },
  { x: 0.3, y: 0.68, zoom: 2.1 },
  { x: 0.8, y: 0.76, zoom: 2.6 },
];

/**
 * The text as a walk through the architect's drawing: with every sentence we stand somewhere else in it. Halfway, the
 * drawing steps back and the letters that came out of it take its place.
 */
export function DrawingDive({ sentences, word }: { sentences: string[]; word: string }) {
  const [at, setAt] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; dragged: boolean } | null>(null);
  const turn = Math.ceil(sentences.length / 2);
  const drawing = at < turn;
  const view = drawing ? VIEWS[at % VIEWS.length] : { x: 0.62, y: 0.4, zoom: 1.35 };
  const char = word[(Math.max(at, turn) - turn) % word.length];
  const go = (to: number) => setAt(within(to, 0, sentences.length - 1));

  const light = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    stage.current!.style.setProperty('--x', x.toFixed(3));
    stage.current!.style.setProperty('--y', y.toFixed(3));
  };
  const keys = (e: KeyboardEvent) => {
    const to = keyTarget(e, at, sentences.length);
    if (to !== undefined) go(to);
  };

  return (
    <div
      ref={stage}
      className='dd'
      role='group'
      aria-label='A walk through the drawing. The arrow keys go on and back.'
      tabIndex={0}
      onKeyDown={keys}
      onPointerMove={light}
      onPointerDown={e => {
        from.current = { x: e.clientX, dragged: false };
      }}
      onPointerUp={e => {
        const start = from.current;
        from.current = null;
        if (!start || (e.target as Element).closest('button')) return;
        const moved = e.clientX - start.x;
        go(at + (moved > 40 ? -1 : 1));
      }}
      onPointerCancel={() => (from.current = null)}
      data-letters={!drawing || undefined}
    >
      <div
        className='dd-camera'
        style={{ '--vx': view.x, '--vy': view.y, '--zoom': view.zoom } as CSSProperties}
        aria-hidden='true'
      >
        <img src={SKETCH} alt='' draggable={false} loading='lazy' />
      </div>
      {!drawing && (
        <div className='dd-letter' key={at}>
          <Glyph char={char} />
        </div>
      )}
      <div className='dd-text' aria-live='polite'>
        <p key={at} dangerouslySetInnerHTML={html(sentences[at])} />
      </div>
      <div className='dd-steps'>
        {sentences.map((sentence, i) => (
          <button
            key={sentence}
            type='button'
            tabIndex={-1}
            aria-label={`Sentence ${i + 1} of ${sentences.length}`}
            aria-current={i === at || undefined}
            data-past={i <= at || undefined}
            onClick={() => setAt(i)}
          />
        ))}
      </div>
    </div>
  );
}

/** The text with its key words alive: each one shows what it means in the picture beside it. */
export function WordsDive({ sentences }: { sentences: string[] }) {
  const words = sentences.flatMap(sentence => [...sentence.matchAll(/<strong>(.*?)<\/strong>/g)].map(m => m[1]));
  const [picked, setPicked] = useState(0);
  let n = 0;
  return (
    <div className='dw'>
      <div className='dw-text'>
        {sentences.map(sentence => (
          <span key={sentence}>
            {sentence.split(/(<strong>.*?<\/strong>)/).map((piece, i) => {
              if (!piece.startsWith('<strong>')) return piece;
              const at = n++;
              return (
                <button
                  key={i}
                  type='button'
                  aria-pressed={picked === at}
                  onPointerEnter={() => setPicked(at)}
                  onFocus={() => setPicked(at)}
                  onClick={() => setPicked(at)}
                >
                  {plain(piece)}
                </button>
              );
            })}{' '}
          </span>
        ))}
      </div>
      <div className='dw-stage'>
        <Scene key={words[picked]} name={SCENES[words[picked]] ?? 'signature'} />
        <p>{words[picked]}</p>
      </div>
    </div>
  );
}

/** The text and a letter that is finished when it has been read: every line of the letter is a bit of the way. */
export function BuildDive({ sentences, char }: { sentences: string[]; char: string }) {
  const list = useRef<HTMLOListElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const [read, setRead] = useState(0);
  const total = SHAPES[char].stripes.length;
  useScrolled(list, ({ top, height, screen }) => {
    const line = screen * 0.62;
    const p = within((line - top) / height);
    stage.current!.style.setProperty('--lines', p.toFixed(4));
    count.current!.textContent = String(Math.round(p * total));
    const items = [...list.current!.children] as HTMLElement[];
    setRead(items.filter(item => item.offsetTop <= p * height).length);
  });
  return (
    <div className='db'>
      <div ref={stage} className='db-stage'>
        <Glyph char={char} />
        <p>
          <span ref={count}>0</span> of {total} lines
        </p>
      </div>
      <ol ref={list}>
        {sentences.map((sentence, i) => (
          <li key={sentence} data-read={i < read || undefined} dangerouslySetInnerHTML={html(sentence)} />
        ))}
      </ol>
    </div>
  );
}
