import { useId } from 'react';

const ROW = 3;
const ROWS = Array.from({ length: 8 }, (_, i) => i);

// The logo redrawn for small sizes on a 94 x 24 grid. Same shapes as sago-logo.png, with 8 stripes per letter instead of
// 21, so each stripe lands on whole pixels at 24 px and at the bar's resting 16 px.
const LETTERS = [
  {
    name: 's',
    parts: [
      { shape: 'M20 0V12H7.5A12.5 12 0 0 1 20 0Z', x: 7.5, w: 12.5, striped: true },
      { shape: 'M0 12.5H12.5A12.5 11.5 0 0 1 0 24Z', x: 0, w: 12.5, striped: false },
    ],
  },
  {
    name: 'a',
    parts: [
      { shape: 'M30 0V24H17Z', x: 17, w: 13, striped: false },
      { shape: 'M31 0L44 24H31Z', x: 31, w: 13, striped: true },
    ],
  },
  {
    name: 'g',
    parts: [
      { shape: 'M54.5 0A12 12 0 0 1 66.5 12H54.5V24A12 12 0 0 1 54.5 0Z', x: 42.5, w: 24, striped: false },
      { shape: 'M54.5 15H66.5V24H54.5Z', x: 54.5, w: 12, striped: true },
    ],
  },
  {
    name: 'o',
    parts: [
      { shape: 'M81 0V24A12 12 0 0 1 81 0Z', x: 69, w: 12, striped: false },
      { shape: 'M82 0A12 12 0 0 1 82 24Z', x: 82, w: 12, striped: true },
    ],
  },
];

/** Every half letter is eight rows cut to its shape: full rows read as solid, half rows as stripes. */
function Letters({ id }: { id: string }) {
  return LETTERS.map((letter, l) => (
    <g key={letter.name} style={{ '--l': l } as React.CSSProperties}>
      {letter.parts.map((part, p) => (
        <g key={p} clipPath={`url(#${id}-${letter.name}${p})`}>
          {ROWS.map(row => (
            <rect
              key={row}
              className='lg-row'
              data-striped={part.striped || undefined}
              x={part.x}
              y={row * ROW}
              width={part.w}
              height={ROW}
              style={{ '--r': row } as React.CSSProperties}
            />
          ))}
        </g>
      ))}
    </g>
  ));
}

/** On hover the halves swap: solid opens into stripes and stripes close, letter by letter. Styles are in logo.css. */
export default function Logo({ on }: { on: boolean }) {
  const id = useId();
  return (
    <svg className='lg' viewBox='0 0 94 24' data-on={on || undefined} aria-hidden>
      <defs>
        {LETTERS.flatMap(letter =>
          letter.parts.map((part, p) => (
            <clipPath key={letter.name + p} id={`${id}-${letter.name}${p}`}>
              <path d={part.shape} />
            </clipPath>
          ))
        )}
      </defs>
      <Letters id={id} />
    </svg>
  );
}
