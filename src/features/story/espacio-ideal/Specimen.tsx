import './specimen.css';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { prefersStill, useSize } from '@/features/about/hooks';
import { useInView } from '@/components/playground/use-in-view';
import { PageButton } from '@/components/ui/page-button';
import { ResetIcon } from '@/components/ui/page-button-icons';
import { within } from '../hooks';
import Glyph, { GlyphPaths, LINE, SHAPES, TALL, TOP } from './Glyph';

/** What can be set: how thick a line is and how far it stands off, in thousandths of the type size; how many are drawn. */
type Setting = { line: number; lines: number; gap: number; track: number };
const AXES = [
  { key: 'line', name: 'Line weight', min: 2, max: 26, step: 0.5, show: (v: number) => v.toFixed(1) },
  { key: 'lines', name: 'Lines drawn', min: 0, max: 1, step: 0.01, show: (v: number) => `${Math.round(v * 100)}%` },
  { key: 'gap', name: 'Pull apart', min: 0, max: 260, step: 1, show: (v: number) => `${Math.round(v)}` },
  { key: 'track', name: 'Tracking', min: -40, max: 300, step: 1, show: (v: number) => `${(v / 1000).toFixed(2)} em` },
] as const;
const [LINE_AXIS, LINES_AXIS, ...SLIDERS] = AXES;

const AS_DRAWN: Setting = { line: LINE, lines: 1, gap: 0, track: 0 };
const STYLES: { name: string; set: Setting }[] = [
  { name: 'As drawn', set: AS_DRAWN },
  { name: 'Hairline', set: { line: 2.5, lines: 1, gap: 0, track: 60 } },
  { name: 'Poster', set: { line: 21, lines: 1, gap: 0, track: -20 } },
  { name: 'Unfinished', set: { line: 9, lines: 0.42, gap: 0, track: 20 } },
  { name: 'Apart', set: { line: LINE, lines: 1, gap: 200, track: 240 } },
];

const PAD = { cols: 7, rows: 4 };
const SPACE = 340;
const LONGEST = 22;
const ROW = 1130;
/** The lines a letter stands between, as heights above and below its middle line. */
const GUIDES = [
  ['Cap height', -797],
  ['Middle', -300],
  ['Baseline', 196],
] as const;

type Placed = { id: string; char: string; x: number; row: number };

/** Breaks the words into the rows that make them largest in the room there is. */
function setType(text: string, track: number, gap: number, room: { w: number; h: number }) {
  const wide = (char: string) => (SHAPES[char]?.w ?? SPACE) + track;
  const widthOf = (row: string) => [...row].reduce((sum, char) => sum + wide(char), 0) + gap;
  const words = text.trim().split(/\s+/);
  let best = { rows: [text], size: 0 };
  for (let breaks = 0; breaks < 1 << (words.length - 1); breaks++) {
    const rows = [words[0]];
    words.slice(1).forEach((word, i) => {
      if ((breaks >> i) & 1) rows.push(word);
      else rows[rows.length - 1] += ` ${word}`;
    });
    const size = Math.min(room.w / Math.max(...rows.map(widthOf)), room.h / (rows.length * ROW - (ROW - TALL)));
    if (size > best.size) best = { rows, size };
  }
  const letters: Placed[] = [];
  let n = 0;
  best.rows.forEach((row, at) => {
    let x = 0;
    for (const char of row) {
      if (SHAPES[char]) letters.push({ id: `${n}${char}`, char, x, row: at });
      x += wide(char);
      n++;
    }
  });
  return { ...best, letters };
}

/** The letters of a small pad cell: the same letter all over, so that only the setting changes from one to the next. */
const CELLS = Array.from({ length: PAD.cols * PAD.rows }, (_, i) => {
  const x = (i % PAD.cols) / (PAD.cols - 1);
  const y = Math.floor(i / PAD.cols) / (PAD.rows - 1);
  return { x, y, line: LINE_AXIS.min + x * (LINE_AXIS.max - LINE_AXIS.min), lines: 1 - y * 0.9 };
});

/** Moves the setting toward a goal, frame by frame, so that everything glides and can be turned around on the way. */
function useGlide(goal: Setting, playing: boolean) {
  const [now, setNow] = useState(goal);
  const at = useRef(goal);
  useEffect(() => {
    if (prefersStill()) {
      at.current = goal;
      setNow(goal);
      return;
    }
    let frame = 0;
    let before = performance.now();
    const began = before;
    const step = (time: number) => {
      const ease = 1 - Math.exp((before - time) / (playing ? 420 : 110));
      before = time;
      // Untouched, it plays by itself: round and round over the pad, slowly.
      const t = (time - began) / 1000;
      const to = playing
        ? { ...AS_DRAWN, line: 11.5 - 8 * Math.cos(t * 0.55), lines: 0.72 + 0.28 * Math.cos(t * 0.83) }
        : goal;
      let left = 0;
      const next = { ...at.current };
      for (const { key, min, max } of AXES) {
        const off = to[key] - next[key];
        next[key] += off * ease;
        left = Math.max(left, Math.abs(off) / (max - min));
      }
      at.current = left < 0.0008 && !playing ? to : next;
      setNow(at.current);
      if (playing || left >= 0.0008) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [goal, playing]);
  return now;
}

/**
 * A place to try the typeface. The words always fill the sheet. The font has one weight, but its letters are made of
 * separate lines, and those can be set: on the pad, with the sliders, or by moving over the letters.
 */
export default function Specimen() {
  const [text, setText] = useState('ESPACIO IDEAL');
  const [goal, setGoal] = useState(AS_DRAWN);
  const [touched, setTouched] = useState(false);
  const [paper, setPaper] = useState(false);
  const [caret, setCaret] = useState<number | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const inView = useInView(sheet, '0px');
  const now = useGlide(goal, !touched && inView);
  const [stage, room] = useSize<HTMLDivElement>();

  const side = room.w < 640 ? 20 : 32;
  const labels = room.w < 640 ? 0 : 84;
  // Above and below the words there is room for the two notes in the corners.
  const space = { w: Math.max(1, room.w - side * 2 - labels), h: Math.max(1, room.h - (labels ? 112 : 88)) };
  const track = Math.round(now.track);
  const gap = Math.round(now.gap);
  const { letters, rows, size } = useMemo(
    () => setType(text.trim() || 'A', track, gap, { w: space.w, h: space.h }),
    [text, track, gap, space.w, space.h]
  );
  const empty = !text.trim();
  const tall = (rows.length * ROW - (ROW - TALL)) * size;
  const top = (room.h - tall) / 2;
  const first = letters[0]?.char ?? 'A';

  // Cleaning up what was typed sends the browser's cursor to the end; bring it back.
  useLayoutEffect(() => {
    if (caret !== null) field.current!.setSelectionRange(caret, caret);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the text changed, not when the cursor moved
  }, [text]);

  const change = (set: Partial<Setting>) => {
    // Taken over from the demonstration: go on from what is on screen.
    setGoal(before => ({ ...(touched ? before : now), ...set }));
    setTouched(true);
  };

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointermove' && !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    const box = pad.current!.getBoundingClientRect();
    const x = within((e.clientX - box.left) / box.width);
    const y = within((e.clientY - box.top) / box.height);
    change({ line: LINE_AXIS.min + x * (LINE_AXIS.max - LINE_AXIS.min), lines: 1 - y });
  };

  /** The lines of the letters around the pointer grow thicker, like a hand that presses on them. */
  const press = useCallback((e: PointerEvent<HTMLElement>) => {
    const gone = e.type === 'pointerleave' || e.pointerType !== 'mouse';
    for (const letter of e.currentTarget.querySelectorAll<SVGGElement>('.sp-letter')) {
      const box = letter.getBoundingClientRect();
      const off = Math.hypot(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2);
      const near = gone ? 0 : within(1 - off / (box.height * 1.5 || 1));
      letter.style.setProperty('--boost', String((near * near * 2).toFixed(2)));
    }
  }, []);

  const chosen = STYLES.find(({ set }) => touched && AXES.every(({ key }) => set[key] === goal[key]));
  const px = (now.line - LINE_AXIS.min) / (LINE_AXIS.max - LINE_AXIS.min);
  const py = 1 - now.lines;
  const vars = { '--line': now.line / LINE, '--lines': now.lines, '--gap': now.gap } as CSSProperties;

  // Where the text cursor stands before each letter, and after the last.
  const stops = rows.flatMap((row, at) => {
    let x = 0;
    const before = [...row].map(char => {
      const stop = { x, row: at };
      x += (SHAPES[char]?.w ?? SPACE) + track;
      return stop;
    });
    return [...before, { x, row: at }];
  });
  const caretAt = caret === null ? null : empty ? stops[0] : (stops[caret] ?? stops[stops.length - 1]);

  /** The cursor goes to the letter that was clicked, not to where the field's own hidden text has it. */
  const placeCaret = (e: MouseEvent<HTMLInputElement>) => {
    if (empty || !e.detail) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left - side) / size;
    const y = (e.clientY - box.top - top) / size;
    const far = stops.map(stop => Math.abs(stop.x - x) + Math.abs((stop.row + 0.44) * ROW - y) * 50);
    const at = Math.min(far.indexOf(Math.min(...far)), text.length);
    e.currentTarget.setSelectionRange(at, at);
    setCaret(at);
  };

  return (
    <div ref={sheet} className='sp'>
      <div
        ref={stage}
        className='sp-stage'
        data-paper={paper || undefined}
        onPointerMove={press}
        onPointerLeave={press}
      >
        {rows.map((_, row) =>
          GUIDES.map(([name, y]) => (
            <span
              key={`${row}${name}`}
              className='sp-guide'
              data-base={name === 'Baseline' || undefined}
              style={{ transform: `translateY(${top + (row * ROW + y - TOP) * size}px)` }}
            >
              {row === 0 && labels > 0 && name}
            </span>
          ))
        )}
        <svg width={room.w} height={room.h} fill='currentColor' aria-hidden='true' style={vars}>
          <g style={{ transform: `translate(${side}px, ${top}px)` }}>
            {letters.map(({ id, char, x, row }) => (
              <g
                key={id}
                className='sp-letter'
                opacity={empty ? 0.2 : undefined}
                style={{ transform: `translate(${x * size}px, ${(row * ROW - TOP) * size}px) scale(${size})` }}
              >
                <GlyphPaths char={char} />
              </g>
            ))}
            {caretAt && (
              <rect
                className='sp-caret'
                width='2'
                height={TALL * size}
                style={{ transform: `translate(${caretAt.x * size - 3}px, ${caretAt.row * ROW * size}px)` }}
              />
            )}
          </g>
        </svg>
        <input
          ref={field}
          type='text'
          aria-label='Write something in the typeface'
          value={text}
          maxLength={LONGEST}
          autoComplete='off'
          autoCapitalize='characters'
          spellCheck={false}
          onChange={e => {
            const { value, selectionStart } = e.target;
            const clean = value
              .normalize('NFD')
              .toUpperCase()
              .replace(/[^A-Z ]/g, '')
              .replace(/^ +/, '')
              .replace(/ {2,}/g, ' ');
            setText(clean);
            setCaret(Math.min(selectionStart ?? clean.length, clean.length));
          }}
          onFocus={e => {
            const { length } = e.target.value;
            e.target.setSelectionRange(length, length);
            setCaret(length);
          }}
          onSelect={e => document.activeElement === e.currentTarget && setCaret(e.currentTarget.selectionStart)}
          onClick={placeCaret}
          onBlur={() => setCaret(null)}
        />
        <p className='sp-hint'>
          {empty
            ? 'Type a word'
            : `${window.matchMedia('(hover: hover)').matches ? 'Click' : 'Tap'} the letters and type`}
        </p>
        <p className='sp-size'>{Math.round(size * TALL)} px</p>
      </div>

      <div className='sp-tools'>
        <div className='sp-styles' role='group' aria-label='Styles'>
          {STYLES.map(({ name, set }) => (
            <PageButton
              key={name}
              chosen={chosen?.name === name}
              onClick={() => {
                setGoal(set);
                setTouched(true);
              }}
            >
              {name}
            </PageButton>
          ))}
        </div>

        {/* Across is how thick the lines are, up how many are drawn. The two fields are for the keyboard. */}
        <div className='sp-pad' onPointerDown={drag} onPointerMove={drag}>
          <div ref={pad} className='sp-field'>
            {CELLS.map(({ x, y, line, lines }, i) => (
              <span
                key={i}
                style={{
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  opacity: 0.2 + 0.6 * within(1 - Math.hypot((x - px) * 1.6, y - py) * 1.5),
                }}
              >
                <Glyph char={first} style={{ '--line': line / LINE, '--lines': lines } as CSSProperties} />
              </span>
            ))}
            {[LINE_AXIS, LINES_AXIS].map(({ key, name, min, max, step }) => (
              <input
                key={key}
                type='range'
                aria-label={name}
                aria-orientation={key === 'lines' ? 'vertical' : undefined}
                min={min}
                max={max}
                step={step}
                value={touched ? goal[key] : now[key]}
                onChange={e => change({ [key]: Number(e.target.value) })}
              />
            ))}
            <span className='sp-thumb' style={{ left: `${px * 100}%`, top: `${py * 100}%` }}>
              <Glyph char={first} style={{ ...vars, '--gap': 0 } as CSSProperties} />
            </span>
          </div>
          <p>
            {[LINE_AXIS, LINES_AXIS].map(({ key, name, show }) => (
              <span key={key}>
                {name} <b>{show(now[key])}</b>
              </span>
            ))}
          </p>
        </div>

        <div className='sp-axes'>
          {SLIDERS.map(({ key, name, min, max, step, show }) => (
            <label key={key} style={{ '--at': (now[key] - min) / (max - min) } as CSSProperties}>
              <span>{name}</span>
              <output>{show(now[key])}</output>
              <input
                type='range'
                min={min}
                max={max}
                step={step}
                value={touched ? goal[key] : now[key]}
                onChange={e => change({ [key]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>

        <div className='sp-ends'>
          <PageButton onClick={() => setPaper(!paper)}>{paper ? 'On black' : 'On paper'}</PageButton>
          <PageButton
            onClick={() => {
              setText('ESPACIO IDEAL');
              setPaper(false);
              setGoal(AS_DRAWN);
              setTouched(true);
            }}
          >
            Reset
            <ResetIcon />
          </PageButton>
        </div>
      </div>
    </div>
  );
}
