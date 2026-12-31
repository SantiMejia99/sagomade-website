import './owning.css';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { prefersStill } from '@/features/about/hooks';
import { useInView } from '@/components/playground/use-in-view';
import { within } from '../hooks';
import Word from './Word';

/** The studio's name in a font that anyone can rent, and in its own. The border between the two follows the pointer. */
export default function Owning() {
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, '0px');
  const [at, setAt] = useState(50);
  const [touched, setTouched] = useState(false);

  // Untouched, the border goes back and forth by itself.
  useEffect(() => {
    if (touched || !inView || prefersStill()) return;
    let frame = 0;
    const began = performance.now();
    const step = (time: number) => {
      setAt(50 + 30 * Math.sin((time - began) / 1900));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [touched, inView]);

  const move = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setTouched(true);
    setAt(within(((e.clientX - box.left) / box.width) * 100, 0, 100));
  };

  return (
    <div
      ref={stage}
      className='ow'
      style={{ '--at': `${at}%` } as CSSProperties}
      onPointerMove={move}
      onPointerDown={move}
    >
      <div className='ow-side ow-rented' aria-hidden='true'>
        <span>ESPACIO</span>
        <span>IDEAL</span>
        <small>Renting</small>
      </div>
      <div className='ow-side ow-owned' aria-hidden='true'>
        <Word text='ESPACIO' />
        <Word text='IDEAL' />
        <small>Owning</small>
      </div>
      <input
        type='range'
        aria-label='From a rented font to their own'
        value={Math.round(at)}
        onChange={e => {
          setTouched(true);
          setAt(Number(e.target.value));
        }}
      />
    </div>
  );
}
