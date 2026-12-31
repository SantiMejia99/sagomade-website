import './overview.css';
import { useMemo, useRef, type CSSProperties } from 'react';
import { useScrolled, within } from '../hooks';
import Chapter from '../Chapter';
import Telling from '../Telling';
import { IN_OVERVIEW } from './pictures';

/** The overview as large text, word after word lit by reading on. */
export default function Overview({ text }: { text: string }) {
  const place = useRef<HTMLDivElement>(null);
  const paragraphs = useMemo(() => text.split(/\n+/).flatMap(paragraph => paragraph.trim() || []), [text]);
  useScrolled(place, ({ top, height, screen }) => {
    place.current!.style.setProperty('--p', within((screen * 0.78 - top) / (height + screen * 0.18)).toFixed(4));
  });
  return (
    <Chapter id='overview' title='Overview'>
      <div ref={place} className='op-read' style={{ '--total': text.split(/\s+/).length } as CSSProperties}>
        <Telling texts={paragraphs} pictures={IN_OVERVIEW} counted />
      </div>
    </Chapter>
  );
}
