import './opening.css';
import { useRef, type CSSProperties } from 'react';
import { useScrolled, within } from '../hooks';
import Chapter from '../Chapter';
import { GlyphPaths, SHAPES, TALL, TOP } from './Glyph';

const ROWS = ['ESPACIO', 'IDEAL'];
const APART = 1130;
const widthOf = (row: string) => [...row].reduce((sum, char) => sum + SHAPES[char].w, 0);
const WIDE = widthOf(ROWS[0]);
/** The letters start one after the other: when each does, and how long it takes, as parts of the whole scroll. */
const COUNT = ROWS.join('').length;
const TAKES = 0.42;

/**
 * The name, put together by scrolling: guide lines first, then the solid half of every letter, then its lines one by one.
 * It stays in place meanwhile, and comes apart again on the way back.
 */
export function BuildOpening({ paragraphs }: { paragraphs: string[] }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useScrolled(track, ({ top, height, screen }) => {
    // Begins while the stage is still coming up, and is done a little before it leaves.
    const way = height - screen;
    stage.current!.style.setProperty('--p', within((screen * 0.55 - top) / (screen * 0.55 + way * 0.86)).toFixed(4));
  });

  let n = 0;
  return (
    <>
      <div ref={track} className='op-track'>
        <div ref={stage} className='op-stage'>
          <svg
            viewBox={`0 ${TOP - 20} ${WIDE} ${APART + TALL + 40}`}
            fill='currentColor'
            role='img'
            aria-label='Espacio Ideal, in its own letters'
          >
            {ROWS.map((row, r) => {
              let x = 0;
              return (
                <g key={row} transform={`translate(0 ${r * APART})`}>
                  {[-797, -300, 196].map((y, i) => (
                    <line
                      key={y}
                      className='op-guide'
                      x2={WIDE}
                      y1={y}
                      y2={y}
                      style={{ '--from': (r * 3 + i) * 0.03 } as CSSProperties}
                    />
                  ))}
                  {[...row].map(char => {
                    const at = x;
                    x += SHAPES[char].w;
                    const from = 0.08 + (n++ / (COUNT - 1)) * (0.9 - TAKES);
                    return (
                      <g
                        key={at}
                        className='op-letter'
                        transform={`translate(${at} 0)`}
                        style={{ '--from': from, '--takes': TAKES } as CSSProperties}
                      >
                        <GlyphPaths char={char} />
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      <Chapter id='overview' title='Overview' layout='columns'>
        <div className='op-words'>
          {paragraphs.map(text => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </Chapter>
    </>
  );
}

/** The overview as large text, word after word lit by reading on. */
export function ReadOpening({ paragraphs }: { paragraphs: string[] }) {
  const text = useRef<HTMLDivElement>(null);
  useScrolled(text, ({ top, height, screen }) => {
    text.current!.style.setProperty('--p', within((screen * 0.78 - top) / (height + screen * 0.18)).toFixed(4));
  });
  const words = paragraphs.map(paragraph => paragraph.split(/\s+/));
  const total = words.flat().length;
  let n = 0;
  return (
    <Chapter id='overview' title='Overview'>
      <div ref={text} className='op-read' style={{ '--total': total } as CSSProperties}>
        {words.map((paragraph, i) => (
          <p key={i}>
            {paragraph.map(word => (
              <span key={n} style={{ '--i': n++ } as CSSProperties}>
                {word}{' '}
              </span>
            ))}
          </p>
        ))}
      </div>
    </Chapter>
  );
}
