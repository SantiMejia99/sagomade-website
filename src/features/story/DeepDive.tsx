import { useId, useState } from 'react';

/** The longer telling of a chapter. It opens in the article itself, so the reader keeps their place. */
export default function DeepDive({ items }: { items?: { title: string; content: string }[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!items) return null;
  return (
    <div className='story-dive'>
      <div id={id} className='story-dive-room' data-open={open || undefined} inert={!open}>
        <div>
          {items.map(item =>
            item.content
              .split(/\n+/)
              .filter(text => text.trim())
              .map(text => <p key={text} dangerouslySetInnerHTML={{ __html: text }} />)
          )}
        </div>
      </div>
      <button type='button' aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Deep Dive'}
        <span aria-hidden='true'>{open ? '↑' : '↓'}</span>
      </button>
    </div>
  );
}
