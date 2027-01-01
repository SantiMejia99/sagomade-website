import './impact.css';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { PageButton } from '@/components/ui/page-button';
import { pointing, prefersStill, useRunning } from '@/features/about/hooks';
import { useInView } from '@/components/playground/use-in-view';
import Chapter from '../Chapter';
import { useSeen } from '../hooks';
import Telling from '../Telling';
import Glyph, { GlyphPaths, SHAPES, TALL, TOP } from './Glyph';
import { ARIAL_SIZE, finest, LETTERS, LINES, MOST, OWN } from './measures';
import { IN_IMPACT } from './pictures';

/** It opens on how things were, and turns by itself once it has been seen. */
const TURNS_AFTER = 1100;
const NEXT_LETTER = 2000;

type TileProps = { area: string; value: string; of: string; children: ReactNode; words?: string };

function Tile({ area, value, of, children, words }: TileProps) {
  return (
    <div className='im-tile' style={{ gridArea: area }}>
      {/* the numbers run, so a screen reader gets them from the sentence at the top */}
      <p className='im-number' aria-hidden='true'>
        <strong>{value}</strong>
        <span>{of}</span>
      </p>
      <div className='im-figure'>{children}</div>
      {words && <Telling texts={[words]} pictures={IN_IMPACT} named />}
    </div>
  );
}

/** A letter of the font over the same one of Arial: what they share is grey. */
function Overlap({ char }: { char: string }) {
  const { w } = SHAPES[char];
  const arial = (
    <text x={w / 2} y={194} fontSize={ARIAL_SIZE} textAnchor='middle' fontFamily='Arial, Helvetica, sans-serif'>
      {char}
    </text>
  );
  return (
    <svg viewBox={`${w / 2 - 920} ${TOP - 90} 1840 ${TALL + 180}`} className='im-overlap'>
      <clipPath id='im-arial'>{arial}</clipPath>
      <g key={char} className='im-own'>
        <GlyphPaths char={char} />
        <g clipPath='url(#im-arial)' className='im-shared'>
          <GlyphPaths char={char} />
        </g>
      </g>
      <g className='im-theirs'>{arial}</g>
    </svg>
  );
}

const DOOR = 210;
const ROOM = { w: 330, h: 232 };
const SIZES = { min: 5, max: 200 };

/** A letter beside a door, at any size from a page to a wall. */
function Scale({ char, cm }: { char: string; cm: number }) {
  const size = cm / TALL;
  return (
    <svg viewBox={`0 0 ${ROOM.w} ${ROOM.h}`} className='im-scale'>
      <path className='im-room' d={`M0 231.5H${ROOM.w}M8 231V${231 - DOOR}h92V231M12 231V${235 - DOOR}h84V231`} />
      <circle className='im-room' cx='87' cy='128' r='3' />
      <g transform={`translate(122 ${231 - cm}) scale(${size}) translate(0 ${-TOP})`}>
        <g className='im-own'>
          <GlyphPaths char={char} />
        </g>
        <text className='im-before' y={200} fontSize={ARIAL_SIZE} fontFamily='Arial, Helvetica, sans-serif'>
          {char}
        </text>
      </g>
    </svg>
  );
}

/**
 * What the typeface changed, in numbers that were measured from it, before and after. All figures look at one letter: the
 * one that is pointed at in any of them, or the next in the alphabet.
 */
export default function Impact({ texts, more }: { texts: string[]; more: ReactNode }) {
  const board = useRef<HTMLDivElement>(null);
  const near = useRef<HTMLDivElement>(null);
  const seen = useSeen(board);
  const inView = useInView(near, '0px');
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [turned, setTurned] = useState(false);
  const after = chosen ?? turned;
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [cm, setCm] = useState(60);

  useEffect(() => {
    if (!seen) return;
    const timer = setTimeout(() => setTurned(true), prefersStill() ? 0 : TURNS_AFTER);
    return () => clearTimeout(timer);
  }, [seen]);
  useEffect(() => {
    if (!inView || held || !after || prefersStill()) return;
    const timer = setInterval(() => setAt(n => (n + 1) % LETTERS.length), NEXT_LETTER);
    return () => clearInterval(timer);
  }, [inView, held, after]);

  const letter = LETTERS[at];
  const letters = useRunning(after ? LETTERS.length : 0, 1100);
  const own = useRunning(after ? OWN : 0, 1100);
  const lines = useRunning(after ? LINES : 0, 1400);

  const look = pointing(n => {
    setHeld(true);
    setAt(n);
  });
  const lookAt = {
    ...look,
    onPointerLeave: (e: PointerEvent) => e.pointerType === 'mouse' && setHeld(false),
  };

  const modes = (
    <div className='im-modes' role='group' aria-label='Before or after the typeface'>
      <PageButton chosen={!after} onClick={() => setChosen(false)}>
        Before
      </PageButton>
      <PageButton chosen={after} onClick={() => setChosen(true)}>
        After
      </PageButton>
    </div>
  );

  return (
    <>
      <Chapter id='impact' title='Impact & Reflection' beside={modes} more={more} />
      <div ref={near} className='story-figure'>
        <p className='sr-only'>
          {`Before: no letters of its own. After: ${LETTERS.length} letters, on average ${OWN}% different from Arial, drawn with ${LINES} lines. On a letter of ${cm} centimetres the finest line is ${finest(cm).toFixed(1)} millimetres.`}
        </p>
        <div ref={board} className='im' data-after={after || undefined}>
          <Tile area='letters' value={`${letters}`} of='letters of its own' words={texts[0]}>
            <div className='im-letters' aria-hidden='true' {...lookAt}>
              {LETTERS.map(({ char }, i) => (
                <span key={char} data-n={i} data-on={i === at || undefined} style={{ '--at': i } as CSSProperties}>
                  <b>{char}</b>
                  <Glyph char={char} />
                </span>
              ))}
            </div>
          </Tile>

          <Tile area='alike' value={`${own}%`} of='different from Arial, on average' words={texts[1]}>
            <Overlap char={letter.char} />
            <p className='im-key' aria-hidden='true'>
              <span>
                <i /> Its own
              </span>
              <span>
                <i /> Same as Arial
              </span>
              <span className='im-this'>
                {letter.char} {after ? letter.own : 0}%
              </span>
            </p>
          </Tile>

          <Tile area='scale' value={after ? `${finest(cm).toFixed(1)} mm` : '–'} of={`finest line at ${cm} cm tall`}>
            <Scale char={letter.char} cm={cm} />
            <input
              type='range'
              aria-label='Height of the letter'
              aria-valuetext={`${cm} centimetres`}
              {...SIZES}
              value={cm}
              style={{ '--part': (cm - SIZES.min) / (SIZES.max - SIZES.min) } as CSSProperties}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setCm(Number(e.target.value))}
            />
          </Tile>

          <Tile area='lines' value={`${lines}`} of='lines, drawn one by one' words={texts[2]}>
            <div className='im-lines' aria-hidden='true' {...lookAt}>
              {LETTERS.map(({ char, lines: count }, i) => (
                <span
                  key={char}
                  data-n={i}
                  data-on={i === at || undefined}
                  style={{ '--at': i, '--count': count, '--most': MOST } as CSSProperties}
                >
                  <em>{count}</em>
                  <i />
                  <b>{char}</b>
                </span>
              ))}
            </div>
          </Tile>
        </div>
      </div>
    </>
  );
}
