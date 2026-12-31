import './overview.css';
import { useRef, type CSSProperties } from 'react';
import { useScrolled, within } from '../hooks';
import Chapter from '../Chapter';

/** The overview as large text, word after word lit by reading on. */
export default function Overview({ paragraphs }: { paragraphs: string[] }) {
  const text = useRef<HTMLDivElement>(null);
  useScrolled(text, ({ top, height, screen }) => {
    text.current!.style.setProperty('--p', within((screen * 0.78 - top) / (height + screen * 0.18)).toFixed(4));
  });
  const words = paragraphs.map(paragraph => paragraph.split(/\s+/));
  const total = words.flat().length;
  let n = 0;
  return (
    <Chapter id='overview' title='Overview'>
      <div ref={text} className='op-read' style={{ '--total': total } as CSSProperties}>
        {words.map((paragraph, i) => (
          <p key={i}>
            {paragraph.map(word => (
              <span key={n} style={{ '--i': n++ } as CSSProperties}>
                {word}{' '}
              </span>
            ))}
          </p>
        ))}
      </div>
    </Chapter>
  );
}
