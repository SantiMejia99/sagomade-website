import { useLayoutEffect, useMemo, useRef } from 'react';
import { VOID, hash01 } from '@/components/playground/void-config';
import { pad2, type GalaxyProject } from './categories';

const R = VOID.readout;

type Segment = { text: string; dim?: boolean };

/**
 * The terminal readout, on the project instead of beside it. Same typing as the current home (terminal-readout.tsx,
 * same tunables), written through refs so React does not render per character. The engine positions it every frame.
 */
export default function GalaxyReadout({
  project,
  touch,
  attach,
}: {
  project: GalaxyProject;
  touch: boolean;
  attach: (el: HTMLElement | null) => void;
}) {
  const lines = useMemo<Segment[][]>(
    () => [
      [{ text: '> ', dim: true }, { text: `OPEN PROJECT_${pad2(project.id)}` }],
      [{ text: project.title.toUpperCase() }],
      [{ text: 'YEAR ......... ', dim: true }, { text: project.year }],
      [{ text: touch ? '[TAP] ' : '[CLICK] ', dim: true }, { text: 'VIEW ' }],
    ],
    [project, touch]
  );
  const segments = useMemo(() => lines.flat(), [lines]);
  const spans = useRef<(HTMLSpanElement | null)[]>([]);

  useLayoutEffect(() => {
    // Each segment's full text is always laid out (invisible), so lines never re-wrap while typing.
    const chars: { seg: number; ch: string; at: number }[] = [];
    const total = segments.reduce((n, s) => n + s.text.length, 0);
    segments.forEach((s, seg) => {
      for (const ch of s.text) chars.push({ seg, ch, at: (R.typeMs * (chars.length + 1)) / total });
    });
    const scrambleMs = R.scrambleSteps * R.glyphStepMs;
    const seed = Math.floor(performance.now() * 1000);
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = now - start;
      const out = segments.map(() => '');
      if (t >= R.typeMs) segments.forEach((s, i) => (out[i] = s.text));
      else
        chars.forEach(({ seg, ch, at }, i) => {
          if (t >= at) out[seg] += ch;
          else if (t >= at - scrambleMs)
            out[seg] +=
              ch === ' '
                ? ' '
                : R.glyphs[
                    Math.floor(hash01(seed, i, Math.floor((t - at + scrambleMs) / R.glyphStepMs)) * R.glyphs.length)
                  ];
        });
      out.forEach((text, i) => {
        const span = spans.current[i];
        if (span && span.textContent !== text) span.textContent = text;
      });
      if (t < R.typeMs) raf = requestAnimationFrame(frame);
    };
    frame(start);
    return () => cancelAnimationFrame(raf);
  }, [segments]);

  let index = 0;
  return (
    <div ref={attach} className='gx-readout' aria-hidden='true'>
      {lines.map((line, l) => (
        <div key={l} className='gx-line'>
          <span className='gx-ghost'>
            {line.map(s => s.text).join('')}
            {l === lines.length - 1 && '█'}
          </span>
          <span className='gx-typed'>
            {line.map(seg => {
              const i = index++;
              return (
                <span
                  key={i}
                  ref={el => {
                    spans.current[i] = el;
                  }}
                  className={seg.dim ? 'gx-dim' : undefined}
                />
              );
            })}
            {l === lines.length - 1 && <span className='gx-cursor'>█</span>}
          </span>
        </div>
      ))}
    </div>
  );
}
