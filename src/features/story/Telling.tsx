import './telling.css';
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useInView } from '@/components/playground/use-in-view';
import { prefersStill, usePicked } from '@/features/about/hooks';
import { usePageScroller } from '@/lib/page-scroller';
import { tailOf } from './tie';

/** How the letters of a word move while its picture is out (telling.css). */
export type Move = 'wave' | 'shake' | 'stretch' | 'settle' | 'tip' | 'heavy' | 'flip' | 'light';
/** What comes out of a phrase when somebody points at it: a picture and a line about it. Only words that name a movement move. */
export type Picture = { show: ReactNode; says: string; move?: Move };
export type Pictures = Record<string, Picture>;

/** A stretch of the text: plain, bold, or a phrase with a picture. */
type Piece = { text: string; bold: boolean; key?: number; tail?: number };
/** `tail` are the pieces at the end that stay on one line; a phrase that is only partly in it says from which letter. */
type Part = { name: string; pieces: Piece[]; tail: Piece[] };

const NAMED = /^<strong>(.*?):?<\/strong>:?\s*(.*)$/s;
/** Every so many ms one of the phrases stirs by itself, so it shows that there is something in them. */
const STIR = 2600;
const STIRS = 900;
/** How long a mouse rests on a phrase before its picture comes, and how long the picture waits for it to come back. */
const RESTS = 110;
const LINGERS = 160;
/** Between a phrase and its picture; and what the picture keeps free at the top, for the logo and the dock. */
const APART = 10;
const HEADER = 72;

/** Cuts the texts up. A phrase is marked once, where it is first said. */
function cut(texts: string[], named: boolean, phrases: string[]) {
  const left = new Set(phrases);
  const keys: string[] = [];
  const parts = texts.map((text): Part => {
    const [, name, words] = (named && NAMED.exec(text)) || [null, '', text];
    const pieces = words.split(/<\/?strong>/).flatMap((stretch, i) => {
      const bold = i % 2 === 1;
      const found: Piece[] = [];
      for (let rest = stretch; rest; ) {
        const [next] = [...left]
          .map(phrase => ({ phrase, at: rest.indexOf(phrase) }))
          .filter(({ at }) => at >= 0)
          .sort((a, b) => a.at - b.at || b.phrase.length - a.phrase.length);
        if (!next) {
          found.push({ text: rest, bold });
          break;
        }
        if (next.at) found.push({ text: rest.slice(0, next.at), bold });
        found.push({ text: next.phrase, bold, key: keys.push(next.phrase) - 1 });
        left.delete(next.phrase);
        rest = rest.slice(next.at + next.phrase.length);
      }
      return found;
    });
    return { name, ...endOf(pieces) };
  });
  return { parts, keys };
}

function endOf(all: Piece[]): Pick<Part, 'pieces' | 'tail'> {
  let from = tailOf(all.map(({ text }) => text).join(''));
  const pieces: Piece[] = [];
  const tail: Piece[] = [];
  for (const piece of all) {
    const { length } = piece.text;
    if (from >= length) pieces.push(piece);
    else if (from <= 0) tail.push(piece);
    else if (piece.key !== undefined) tail.push({ ...piece, tail: from });
    else {
      pieces.push({ ...piece, text: piece.text.slice(0, from) });
      tail.push({ ...piece, text: piece.text.slice(from) });
    }
    from -= length;
  }
  return { pieces, tail };
}

/** A phrase, cut into letters that can move. It still breaks between its words, up to where the tail begins. */
function Letters({ text, tail = 0 }: { text: string; tail?: number }) {
  let n = 0;
  const write = (part: string) =>
    part.split(' ').map((word, w) => (
      <Fragment key={w}>
        {w > 0 && ' '}
        <span className='tl-whole'>
          {[...word].map(letter => (
            <i key={n} style={{ '--i': n++ } as CSSProperties}>
              {letter}
            </i>
          ))}
        </span>
      </Fragment>
    ));
  return (
    <>
      {tail > 0 && <>{write(text.slice(0, tail).trimEnd())} </>}
      <span className={tail ? 'tl-tail' : undefined}>{write(text.slice(tail))}</span>
    </>
  );
}

type TellingProps = {
  /** Paragraphs, with their bold words as `<strong>`. */
  texts: string[];
  /** The texts are stored as `<strong>Name:</strong> text`, and the name goes above. */
  named?: boolean;
  pictures: Pictures;
  /** Gives every word its number, `--w`, so that the text can be lit word by word. */
  counted?: boolean;
};

/** Text to read, in which some phrases show what they mean: a small moving picture comes out of them. */
export default function Telling({ texts, named = false, pictures, counted = false }: TellingProps) {
  const box = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [on, setOn, letGo] = usePicked<number>(box);
  /** The picture that is out, or on its way back into its phrase. */
  const [out, setOut] = useState<number | null>(null);
  if (on !== null && on !== out) setOut(on);
  const { parts, keys } = useMemo(() => cut(texts, named, Object.keys(pictures)), [texts, named, pictures]);
  /** Where the mouse came in: a phrase over two lines shows its picture at the line it is on. */
  const came = useRef({ x: 0, y: 0 });
  const waiting = useRef(0);
  useEffect(() => () => clearTimeout(waiting.current), []);
  const pick = (key: number | null, after = 0) => {
    clearTimeout(waiting.current);
    if (after) waiting.current = window.setTimeout(() => setOn(key), after);
    else setOn(key);
  };
  const scroller = usePageScroller();
  const phrase = (key: number) => box.current!.querySelector<HTMLElement>(`[data-key="${key}"]`)!;

  useLayoutEffect(() => {
    if (on === null) return;
    const lines = [...phrase(on).getClientRects()];
    const { x: cx, y: cy } = came.current;
    const word = lines.find(r => cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) ?? lines[0];
    const { top } = lines[0];
    const { bottom } = lines[lines.length - 1];
    const home = box.current!.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h, style } = card.current!;
    // Above the phrase; under it where there is no room above.
    const panel = box.current!.closest('[role=dialog] *')?.closest('.overflow-y-auto');
    const inside = panel ?? scroller; // the pop-up, or the small window, it must stay in
    const ceiling = inside ? inside.getBoundingClientRect().top + 8 : HEADER;
    const above = top - h - APART > ceiling;
    const middle = word.left + word.width / 2 - home.left;
    const x = Math.max(0, Math.min(home.width - w, middle - w / 2));
    style.left = `${x}px`;
    style.top = `${(above ? top - h - APART : bottom + APART) - home.top}px`;
    style.setProperty('--from', above ? '8px' : '-8px');
  }, [on, scroller]);

  useEffect(() => {
    if (on === null) return;
    // Before anything else hears it: Escape puts the picture away, not the page or the pop-up around it.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOn(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [on, setOn]);

  const near = useInView(box, '-10% 0px');
  useEffect(() => {
    if (!near || on !== null || !keys.length || prefersStill()) return;
    let n = Math.floor(Math.random() * keys.length);
    let over = 0;
    const text = box.current!;
    const timer = setInterval(() => {
      const word = phrase(n++ % keys.length);
      word.dataset.stir = '';
      over = window.setTimeout(() => delete word.dataset.stir, STIRS);
    }, STIR);
    return () => {
      clearInterval(timer);
      clearTimeout(over);
      text.querySelectorAll<HTMLElement>('[data-stir]').forEach(word => delete word.dataset.stir);
    };
  }, [near, on, keys]);

  let w = 0;
  const count = () => ({ '--w': w++ }) as CSSProperties;
  const write = ({ text, bold, key, tail }: Piece, i: number) => {
    if (key !== undefined)
      return (
        <span
          key={i}
          className='tl-key'
          style={counted ? count() : undefined}
          data-key={key}
          data-on={on === key || undefined}
          data-move={pictures[text].move}
          role='button'
          aria-label={text}
          tabIndex={0}
          onPointerEnter={e => {
            if (e.pointerType !== 'mouse') return;
            came.current = { x: e.clientX, y: e.clientY };
            pick(key, RESTS);
          }}
          onPointerLeave={e => e.pointerType === 'mouse' && pick(null, LINGERS)}
          onClick={e => {
            came.current = { x: e.clientX, y: e.clientY };
            pick(on === key && !window.matchMedia('(hover: hover)').matches ? null : key);
          }}
          onFocus={e => e.currentTarget.matches(':focus-visible') && pick(key)}
          onBlur={letGo.onBlur}
        >
          <Letters text={text} tail={tail} />
        </span>
      );
    const words = counted
      ? text.split(/(?<=\s)/).map((word, n) => (
          <span key={n} style={count()}>
            {word}
          </span>
        ))
      : text;
    return bold ? <strong key={i}>{words}</strong> : <Fragment key={i}>{words}</Fragment>;
  };

  return (
    <div
      ref={box}
      className='tl'
      data-on={on !== null || undefined}
      onPointerDown={e => !(e.target as Element).closest('.tl-key') && pick(null)}
    >
      {parts.map(({ name, pieces, tail }, p) => (
        <div key={p} className='tl-part'>
          {name && <h3>{name}</h3>}
          <p>
            {pieces.map(write)}
            <span className='tl-tail'>{tail.map(write)}</span>
          </p>
        </div>
      ))}
      {out !== null && (
        <div
          ref={card}
          key={out}
          className='tl-picture'
          data-back={on === null || undefined}
          aria-hidden='true'
          onAnimationEnd={e => e.target === e.currentTarget && on === null && setOut(null)}
        >
          <div className='tl-stage'>{pictures[keys[out]].show}</div>
          <p>{pictures[keys[out]].says}</p>
        </div>
      )}
    </div>
  );
}
