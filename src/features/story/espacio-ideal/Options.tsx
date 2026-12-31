import './options.css';
import { useState } from 'react';
import { createPortal } from 'react-dom';

export type DiveStyle = 'drawing' | 'words' | 'build';
export type Choice = { opening: 'build' | 'read'; chapters: 'side' | 'columns'; dive: 'mixed' | DiveStyle };
export const FIRST: Choice = { opening: 'build', chapters: 'side', dive: 'mixed' };

const ROWS = [
  { key: 'opening', name: 'Opening', at: 'overview', options: { build: 'Build', read: 'Read' } },
  { key: 'chapters', name: 'Chapters', at: 'vision-title', options: { side: 'Side title', columns: 'Columns' } },
  {
    key: 'dive',
    name: 'Deep Dives',
    at: 'vision',
    options: { mixed: 'Mixed', drawing: 'Drawing', words: 'Words', build: 'Build' },
  },
] as const;

/** PROTOTYPE ONLY: to compare the options on localhost. Goes, with the options that are not chosen, before this is pushed. */
export default function Options({
  choice,
  onChoose,
}: {
  choice: Choice;
  onChoose: (next: Choice, at: string) => void;
}) {
  const [open, setOpen] = useState(() => window.innerWidth >= 1024);
  if (window.location.hostname !== 'localhost') return null;
  return createPortal(
    <aside className='opt' aria-label='Options to compare'>
      <button type='button' aria-expanded={open} onClick={() => setOpen(!open)}>
        Options {open ? '–' : '+'}
      </button>
      {open &&
        ROWS.map(({ key, name, at, options }) => (
          <div key={key} role='group' aria-label={name}>
            <span>{name}</span>
            {Object.entries(options).map(([value, label]) => (
              <button
                key={value}
                type='button'
                aria-pressed={choice[key] === value}
                onClick={() => onChoose({ ...choice, [key]: value }, at)}
              >
                {label}
              </button>
            ))}
          </div>
        ))}
    </aside>,
    document.body
  );
}
