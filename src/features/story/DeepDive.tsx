import { useId, type ReactNode } from 'react';

type DeepDiveProps = {
  open: boolean;
  onToggle: (open: boolean) => void;
  /** What the reader will do in there. */
  hint: string;
  /** A drawing at the end of the closed strip. */
  sign?: ReactNode;
  children: ReactNode;
};

/** The longer telling of a chapter. It opens in the article itself, so the reader keeps their place. */
export default function DeepDive({ open, onToggle, hint, sign, children }: DeepDiveProps) {
  const id = useId();
  return (
    <div className='story-dive' data-open={open || undefined}>
      <button type='button' aria-expanded={open} aria-controls={id} onClick={() => onToggle(!open)}>
        <strong>Deep Dive</strong>
        <span>{open ? 'Close' : hint}</span>
        {sign}
      </button>
      <div id={id} className='story-dive-room' inert={!open}>
        <div>{children}</div>
      </div>
    </div>
  );
}

/** Splits a longer telling, stored as HTML, into its sentences. */
export function sentencesOf(items: { content: string }[]): string[] {
  return items.flatMap(item =>
    item.content
      .split(/\n+/)
      .flatMap(paragraph => paragraph.trim().split(/(?<=[.!?])\s+(?=[A-Z])/))
      .filter(Boolean)
  );
}
