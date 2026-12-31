// The page buttons' icons, 18px, drawn like Lucide's. Each has one movement, which starts with its button's hover (page-button.css).

const svg = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/** Flies out at the top right while its double comes in from the bottom left. */
export function OpenIcon() {
  const arrow = 'M7 7h10v10M7 17 17 7';
  return (
    <svg {...svg} className='pb-open'>
      <g>
        <path d={arrow} />
        <path d={arrow} transform='translate(-24 24)' />
      </g>
    </svg>
  );
}

/** The arrow drops into the tray and a new one follows from above. */
export function DownloadIcon() {
  const arrow = 'M12 3v12M7 10l5 5 5-5';
  return (
    <svg {...svg} className='pb-download'>
      <svg width='24' height='17' viewBox='0 0 24 17'>
        <g>
          <path d={arrow} />
          <path d={arrow} transform='translate(0 -20)' />
        </g>
      </svg>
      <path d='M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3' />
    </svg>
  );
}

/** Winds back a little on hover; a click lets it go for a full turn. */
export function ResetIcon() {
  return (
    <svg {...svg} className='pb-reset'>
      <path d='M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' />
      <path d='M3 3v5h5' />
    </svg>
  );
}

/** Turns a quarter. */
export function CloseIcon() {
  return (
    <svg {...svg} className='pb-close'>
      <path d='M18 6 6 18M6 6l12 12' />
    </svg>
  );
}

/** Leans the way the text will go, and flips once it is open. */
export function ExpandIcon({ open }: { open: boolean }) {
  return (
    <svg {...svg} className='pb-expand' data-open={open || undefined}>
      <path d='m6 9 6 6 6-6' />
    </svg>
  );
}
