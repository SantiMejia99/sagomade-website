import { useEffect, useRef, useState } from 'react';
import { prefersStill } from './hooks';
import Tile from './Tile';

// From this site's own last build.
const STEPS = [
  ['Lint', 'OK'],
  ['Types', 'OK'],
  ['Files', '107'],
  ['Privacy', 'Clean'],
  ['Built', '2.6 s'],
];
const LINE_MS = 330;

/** Replays the build of this site. At the end the page is put together again, tile by tile. */
export default function Build() {
  const [line, setLine] = useState(STEPS.length);
  const running = line < STEPS.length;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setLine(line + 1);
      if (line + 1 < STEPS.length || prefersStill()) return;
      const mine = box.current!.getBoundingClientRect();
      document.querySelectorAll('.about-tile').forEach(tile => {
        const r = tile.getBoundingClientRect();
        const far = Math.hypot(r.left + r.width / 2 - mine.left, r.top + r.height / 2 - mine.top);
        tile.animate(
          [
            { clipPath: 'inset(0 0 100% 0 round 32px)', transform: 'translateY(24px)' },
            { clipPath: 'inset(0 0 0 0 round 32px)', transform: 'none' },
          ],
          { duration: 620, delay: far * 0.45, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
        );
      });
    }, LINE_MS);
    return () => clearTimeout(timer);
  }, [line, running]);

  return (
    <Tile area='build' title='This site'>
      <div ref={box} className='about-console' aria-live='polite'>
        <p>
          <i>&gt;</i> npm run build
        </p>
        {STEPS.slice(0, line).map(([name, value]) => (
          <p key={name}>
            <i>{`${name} `.padEnd(12, '.')}</i> {value}
          </p>
        ))}
        {running && <p className='about-cursor'>█</p>}
      </div>
      <button type='button' className='about-run' disabled={running} onClick={() => setLine(0)}>
        {running ? 'Building' : 'Build it again'}
      </button>
    </Tile>
  );
}
