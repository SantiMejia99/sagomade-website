import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { prefersStill } from '@/features/about/hooks';
import { useSeen } from '../hooks';

const MONTHS = 6;
/** The design's calendar: its width, and where each month starts and how wide it is. */
const WIDTH = 1700;
const MONTH = { w: 220, starts: [0, 303, 596, 889, 1182, 1475] };

type Step = { title: string; text: string; x: number; y: number; w: number; label: number; months: [number, number] };
const STEPS: Step[] = [
  {
    title: 'Analysis & Framework',
    text: 'Mapped key proportions and alignments from sketches to establish a foundation. Defined guiding principles: type as structure, rhythm as proportion.',
    x: 0,
    y: 172,
    w: 516,
    label: 116,
    months: [1, 2],
  },
  {
    title: 'Sketching & Grid Development',
    text: 'Created template grids in Illustrator and built each glyph as a constructed object, shared angles, and line rhythm formed the system’s backbone.',
    x: 304,
    y: 345,
    w: 518,
    label: 130,
    months: [2, 3],
  },
  {
    title: 'Form Exploration',
    text: 'Refined the alphabet to balance detail. Limited the family to one precise weight to preserve integrity and unity.',
    x: 599,
    y: 170,
    w: 432,
    label: 116,
    months: [3, 4],
  },
  {
    title: 'Digital Construction & Proofing',
    text: 'Vector forms were imported into FontForge for refinement: adjusting Béziers, spacing, and kerning. Created mockups in print and signage to validate proportion and visibility.',
    x: 822,
    y: 512,
    w: 592,
    label: 134,
    months: [4, 5],
  },
  {
    title: 'Collaboration & Finalization',
    text: 'Shared proofs with the architect. Adjustments to stroke ratios and terminal lengths finalized the system. Delivered OTF font, and proof sheets.',
    x: 1107,
    y: 677,
    w: 593,
    label: 140,
    months: [5, 6],
  },
];

const middle = (month: number) => MONTH.starts[month - 1] + MONTH.w / 2;
const monthAt = (x: number) => MONTH.starts.filter(start => x >= start - 40).length || 1;

/**
 * Six months of work. It is told once from left to right; after that the pointer, a finger or the arrow keys move through
 * the months, and the work of that moment lights up.
 */
export default function Timeline() {
  const chart = useRef<HTMLDivElement>(null);
  const seen = useSeen(chart);
  /** Where in the calendar we are, or null when nobody is looking. */
  const [at, setAt] = useState<number | null>(null);
  const [told, setTold] = useState(0);
  const touched = useRef(false);

  useEffect(() => {
    if (!seen) return;
    if (prefersStill()) {
      setTold(WIDTH);
      return;
    }
    let frame = 0;
    const began = performance.now();
    const step = () => {
      const x = Math.min(1, (performance.now() - began) / 5200) * WIDTH;
      setTold(x);
      if (!touched.current) setAt(x < WIDTH ? x : null);
      if (x < WIDTH) frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [seen]);

  const point = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    touched.current = true;
    setAt(Math.max(0, Math.min(WIDTH, ((e.clientX - box.left) / box.width) * WIDTH)));
  };
  const leave = () => setAt(null);
  const month = at === null ? null : monthAt(at);

  return (
    <div
      ref={chart}
      className='ei-time'
      data-pointed={at !== null || undefined}
      style={{ '--at': at ?? 0 } as CSSProperties}
      onPointerMove={point}
      onPointerDown={point}
      onPointerLeave={e => e.pointerType === 'mouse' && leave()}
    >
      <div className='ei-months' aria-hidden='true'>
        {MONTH.starts.map((x, i) => (
          <span key={x} data-on={month === i + 1 || undefined} style={{ '--x': x } as CSSProperties}>
            Month {i + 1}
          </span>
        ))}
      </div>
      <input
        type='range'
        aria-label='Month'
        aria-valuetext={`Month ${month ?? 1}: ${STEPS.filter(s => s.months.includes(month ?? 1))
          .map(s => s.title)
          .join(', ')}`}
        min={1}
        max={MONTHS}
        value={month ?? 1}
        onChange={e => {
          touched.current = true;
          setAt(middle(Number(e.target.value)));
        }}
        onFocus={() => {
          touched.current = true;
          setAt(now => now ?? middle(1));
        }}
        onBlur={leave}
      />
      <div className='ei-now' aria-hidden='true' />
      <ol>
        {STEPS.map(({ title, text, x, y, w, label, months: [from, to] }) => (
          <li
            key={title}
            className='ei-card ei-step'
            data-told={told >= x || undefined}
            data-on={(at !== null && at >= x && at <= x + w) || undefined}
            style={{ '--x': x, '--y': y, '--w': w, '--label': label } as CSSProperties}
          >
            <span className='ei-span'>
              <span aria-hidden='true'>
                {Array.from({ length: MONTHS }, (_, i) => (
                  <i key={i} data-on={(i + 1 >= from && i + 1 <= to) || undefined} />
                ))}
              </span>
              Months {from}–{to}
            </span>
            <svg className='ei-marker' viewBox='0 0 16 16' aria-hidden='true'>
              <circle cx='8' cy='8' r='8' fill='#808080' />
              <circle cx='8' cy='8' r='3' fill='#fff' />
            </svg>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
