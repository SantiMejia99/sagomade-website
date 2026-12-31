import './full-story.css';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import type { Detail } from '../types';
import Scene, { SCENES } from './Scenes';

export type Part = { title: string; items: Detail[] };

const MARKED = /<strong>(.*?)<\/strong>/;

/**
 * The longer telling of every chapter, in one place: pick a chapter, read, and point at a marked word to see what it means
 * in the picture.
 */
export default function FullStory({ parts }: { parts: Part[] }) {
  const id = useId();
  const tabs = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState(0);
  const [picked, setPicked] = useState(0);

  // Splitting on the marks leaves the marked words at every odd place.
  const paragraphs = parts[part].items
    .flatMap(item => item.content.split(/\n+/))
    .filter(text => text.trim())
    .map(text => text.trim().split(MARKED));
  const words = paragraphs.flatMap(pieces => pieces.filter((_, i) => i % 2));

  const open = (to: number) => {
    setPart(to);
    setPicked(0);
  };
  // The chapters are a list on a wide screen and a row on a small one, so both pairs of arrows go through them.
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const to = (part + step + parts.length) % parts.length;
    open(to);
    (tabs.current!.children[to] as HTMLElement).focus();
  };

  let n = 0;
  return (
    <div className='fs'>
      <div className='fs-side'>
        <div ref={tabs} className='fs-parts' role='tablist' aria-label='Chapters' onKeyDown={keys}>
          {parts.map(({ title }, i) => (
            <button
              key={title}
              type='button'
              role='tab'
              id={`${id}-${i}`}
              aria-controls={id}
              aria-selected={i === part}
              tabIndex={i === part ? 0 : -1}
              onClick={() => open(i)}
            >
              {title}
            </button>
          ))}
        </div>
        <div className='fs-stage'>
          <Scene key={`${part} ${picked}`} name={SCENES[words[picked]] ?? 'signature'} />
          <p>{words[picked]}</p>
        </div>
      </div>
      <div key={part} id={id} className='fs-text' role='tabpanel' aria-labelledby={`${id}-${part}`}>
        {paragraphs.map((pieces, p) => (
          <p key={p}>
            {pieces.map((piece, i) => {
              if (i % 2 === 0) return piece;
              const at = n++;
              return (
                <button
                  key={i}
                  type='button'
                  aria-pressed={picked === at}
                  onPointerEnter={() => setPicked(at)}
                  onFocus={() => setPicked(at)}
                  onClick={() => setPicked(at)}
                >
                  {piece}
                </button>
              );
            })}
          </p>
        ))}
      </div>
    </div>
  );
}
