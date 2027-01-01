import './vision.css';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { prefersStill } from '@/features/about/hooks';
import { useInView } from '@/components/playground/use-in-view';
import { useSeen, within } from '../hooks';
import Telling from '../Telling';
import { IN_VISION } from './pictures';
import Word from './Word';

/** Fonts that come with every computer, and how large each has to be to look as large as the others. */
const EVERYDAY = [
  ['Arial, Helvetica, sans-serif', 1],
  ["'Times New Roman', Times, serif", 1.1],
  ['Verdana, Geneva, sans-serif', 0.86],
  ["'Courier New', Courier, monospace", 0.9],
  ['Georgia, serif', 1],
  ["'Trebuchet MS', sans-serif", 1.02],
] as const;
const EACH = 1300;

const along = (e: PointerEvent<HTMLElement>) => {
  const box = e.currentTarget.getBoundingClientRect();
  return within((e.clientX - box.left) / box.width);
};

/** The name of the studio twice: as anybody can write it, and in its own letters. What was wrong stands under the first. */
export default function Vision({ texts }: { texts: string[] }) {
  const figure = useRef<HTMLDivElement>(null);
  const near = useRef<HTMLDivElement>(null);
  const seen = useSeen(figure);
  const inView = useInView(near, '0px');
  const [font, setFont] = useState(0);
  const [held, setHeld] = useState(false);
  const own = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!inView || held || prefersStill()) return;
    const timer = setInterval(() => setFont(n => (n + 1) % EVERYDAY.length), EACH);
    return () => clearInterval(timer);
  }, [inView, held]);

  const [family, size] = EVERYDAY[font];
  const draw = (lines: number | null) =>
    lines === null
      ? own.current!.style.removeProperty('--lines')
      : own.current!.style.setProperty('--lines', lines.toFixed(3));

  return (
    <div ref={near}>
      <div ref={figure} className='vi' data-seen={seen || undefined}>
        <div className='vi-side'>
          {/* Moving across goes through the fonts. */}
          <div
            className='vi-panel'
            role='img'
            aria-label='Espacio Ideal, written in one everyday font after another'
            onPointerMove={e => {
              setHeld(true);
              setFont(Math.min(EVERYDAY.length - 1, Math.floor(along(e) * EVERYDAY.length)));
            }}
            onPointerLeave={() => setHeld(false)}
          >
            <span className='vi-label'>Generic font</span>
            <span className='vi-everyday' style={{ fontFamily: family, '--size': size } as CSSProperties}>
              Espacio
              <br />
              Ideal
            </span>
            <span className='vi-ticks'>
              {EVERYDAY.map(([name], i) => (
                <i key={name} data-on={i === font || undefined} />
              ))}
            </span>
          </div>
          <Telling texts={texts.slice(0, 1)} pictures={IN_VISION} named />
        </div>
        <div className='vi-side'>
          {/* Moving across draws the lines of the letters, from none to all. */}
          <div
            ref={own}
            className='vi-panel vi-own'
            role='img'
            aria-label='Espacio Ideal, in the letters drawn for the studio'
            onPointerMove={e => e.pointerType === 'mouse' && draw(within(along(e) * 1.25 - 0.1))}
            onPointerLeave={() => draw(null)}
          >
            <span className='vi-label'>Its own typeface</span>
            <span className='vi-name'>
              <Word text='ESPACIO' />
              <Word text='IDEAL' />
            </span>
          </div>
          <Telling texts={texts.slice(1)} pictures={IN_VISION} named />
        </div>
      </div>
    </div>
  );
}
