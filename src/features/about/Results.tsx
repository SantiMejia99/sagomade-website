import { memo, useState, type CSSProperties } from 'react';
import { projectById, results } from './data';
import { useRunning } from './hooks';
import Square from './Square';
import Tile from './Tile';

const HUNDRED = Array.from({ length: 100 }, (_, n) => n);

/** A hundred squares per result. Point at them to see how it was before, click for the next one. */
export default memo(function Results() {
  const [index, setIndex] = useState(0);
  const [before, setBefore] = useState(false);
  const { id, text, ...result } = results[index];
  const { client } = projectById(id);

  // "76% less" leaves 24 of the hundred squares.
  const less = result.after < result.before;
  const percent = before ? (less ? 0 : result.before) : less ? result.before - result.after : result.after;
  const words = before ? 'before the work started' : text;
  const shown = useRunning(percent);
  const filled = before ? result.before : result.after;

  const next = () => {
    setBefore(false);
    setIndex((index + 1) % results.length);
  };

  return (
    <Tile area='results' title='What the work did' note={before ? `${client}, before` : client}>
      <button type='button' className='about-over' aria-label='Next result' onClick={next} />
      <div className='about-result'>
        <button
          type='button'
          className='about-hundred'
          aria-label='See how it was before, press for the next result'
          onPointerEnter={e => e.pointerType === 'mouse' && setBefore(true)}
          onPointerLeave={() => setBefore(false)}
          onFocus={e => e.currentTarget.matches(':focus-visible') && setBefore(true)}
          onBlur={() => setBefore(false)}
          onClick={next}
        >
          {HUNDRED.map(n => (
            <Square
              key={n}
              empty={n >= filled}
              striped={!before && !less && n >= result.before && n < result.after}
              style={{ '--n': n } as CSSProperties}
            />
          ))}
        </button>
        {/* The number runs, so a screen reader gets the sentence below instead. */}
        <div aria-hidden>
          <strong className='about-big'>{shown}%</strong>
          <p>{words}</p>
        </div>
      </div>
      <span className='about-pages' aria-hidden>
        {results.map((r, n) => (
          <i key={r.id} data-at={n === index || undefined} />
        ))}
      </span>
      <p className='sr-only' role='status'>
        {`${client}: ${percent}% ${words}`}
      </p>
    </Tile>
  );
});
