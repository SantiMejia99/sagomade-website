import { Fragment, useEffect, useRef, useState, type PointerEvent } from 'react';
import { products, type Product } from './builds';
import { projectById, type Project } from './data';
import { useSize } from './hooks';
import ProjectLink from './ProjectLink';
import { scenes, type Letter, type Scene } from './scenes';
import { FAMILY } from './shapes';
import Tile from './Tile';
import { clean, useLoop } from './useLoop';

/** What he can do. A number is a project on this site, a name one of the products. */
const DESIGN = [
  { word: 'brands', scene: scenes.brands, id: 14 },
  { word: 'typefaces', scene: scenes.typefaces, id: 2 },
  { word: 'magazines', scene: scenes.magazines, id: 6 },
  { word: 'packaging', scene: scenes.packaging, id: 4 },
  { word: 'books', scene: scenes.books, id: 11 },
];
const CODE = [
  { word: 'web apps', scene: scenes.webApps, id: 'match' },
  { word: 'dashboards', scene: scenes.dashboards, id: 'finance' },
  { word: 'AI agents', scene: scenes.agents, id: 'kit' },
  { word: '3D sites', scene: scenes.sites, id: 'site' },
];
type Word = { word: string; scene: Scene; id: number | string };
const WORDS: Word[] = [...DESIGN, ...CODE];

/** Every so many seconds one of the words stirs by itself. */
const STIR = 2.6;
/** After a tap the word plays this long. */
const TAPPED = 6;
/** The scenes are this much larger than the type. */
const LARGER = 1.7;
/** With reduced motion a scene is a picture, taken at this moment. */
const PICTURE = 1.35;

type Props = { onProject: (project: Project) => void; onProduct: (product: Product) => void };

/** Who he is, in two sentences. What the words mean comes out of them. */
export default function Intro({ onProject, onProduct }: Props) {
  const [box, { w, h }] = useSize<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<(HTMLElement | null)[]>([]);
  const [on, setOn] = useState<number | null>(null);
  /** The scene on the canvas. It stays a moment after its word is left. */
  const now = useRef({ n: -1, t: 0, k: 0, x: 0, y: 0, size: 24 });
  const stir = useRef({ n: 0, t: -1 });
  const touch = useRef({ is: false, again: false });

  useEffect(() => {
    void document.fonts.load(`40px ${FAMILY}`);
  }, []);

  const move = (n: number, of: (i: number, count: number) => Letter) => {
    const el = words.current[n];
    if (!el) return;
    const letters = el.querySelectorAll<HTMLElement>('i');
    letters.forEach((letter, i) => {
      const { y = 0, turn = 0, wide = 1 } = of(i, letters.length);
      letter.style.transform = y || turn || wide !== 1 ? `translateY(${y}em) rotate(${turn}rad) scaleX(${wide})` : '';
    });
  };

  const wake = useLoop(box, (seconds, still) => {
    if (!canvas.current || !w) return;
    const s = now.current;
    if (on !== null && s.n !== on) {
      if (s.n >= 0) move(s.n, () => ({}));
      Object.assign(s, { n: on, t: 0, k: 0 });
    }
    const el = words.current[s.n];
    if (el) {
      // Every time anew: the lines can break elsewhere while a word is on.
      const r = el.getBoundingClientRect();
      const home = box.current!.getBoundingClientRect();
      s.size = parseFloat(getComputedStyle(el).fontSize) * LARGER;
      const half = WORDS[s.n].scene.half * s.size;
      s.x = Math.max(half + 8, Math.min(w - half - 8, r.left - home.left + r.width / 2));
      s.y = r.top - home.top + r.height * 0.22;
    }
    const target = on === null ? 0 : 1;
    s.k = still ? target : Math.max(0, Math.min(1, s.k + (target ? seconds * 8 : -seconds * 6)));
    s.t = still ? PICTURE : s.t + seconds;
    if (touch.current.is && on !== null && s.t > TAPPED) setOn(null);

    const ctx = s.n >= 0 ? clean(canvas.current, w, h) : null; // empty already while no word is on
    if (ctx && s.k > 0) {
      const { scene } = WORDS[s.n];
      // The text behind it makes room, softly: only the shadow of a block that is far outside.
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const away = 4000;
      ctx.save();
      ctx.globalAlpha = s.k;
      ctx.shadowColor = '#191919';
      ctx.shadowBlur = s.size * 1.1 * ratio;
      ctx.shadowOffsetX = away * ratio;
      ctx.fillRect(
        s.x - scene.half * s.size - away,
        s.y - scene.tall * s.size,
        scene.half * 2 * s.size,
        (scene.tall - 0.45) * s.size
      );
      ctx.restore();
      ctx.save();
      ctx.translate(s.x, s.y);
      // It goes back into the word it came from.
      if (!target) ctx.scale(s.k, s.k);
      scene.draw(ctx, s.t, s.size);
      ctx.restore();
      if (!still)
        move(s.n, (i, n) => {
          const { y = 0, turn = 0, wide = 1 } = scene.letter(i, n, s.t);
          return target
            ? { y, turn, wide }
            : { y: y * s.k, turn: turn % (Math.PI * 2) ? turn * s.k : 0, wide: 1 + (wide - 1) * s.k };
        });
    } else if (s.n >= 0) {
      move(s.n, () => ({}));
      s.n = -1;
      stir.current.t = -1;
    }
    if (still) return false;

    // Nobody here: the words take turns, so it shows that there is something in them.
    if (s.n >= 0) return;
    const q = stir.current;
    q.t += seconds;
    if (q.t < 0) return;
    move(q.n, i => ({ y: -0.2 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (q.t - i * 0.05) / 0.4)))) }));
    if (q.t > STIR) {
      move(q.n, () => ({}));
      q.n = (q.n + 1) % WORDS.length;
      q.t = 0;
    }
  });
  useEffect(() => {
    // Whatever was stirring lies down again.
    if (on !== null) move(stir.current.n, () => ({}));
    wake.current();
  }, [wake, on, w, h]);

  // A tap anywhere else puts it back.
  useEffect(() => {
    if (on === null) return;
    const away = (e: globalThis.PointerEvent) =>
      !words.current.some(el => el?.contains(e.target as Node)) && setOn(null);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [on]);

  const show = (n: number) => {
    setOn(n);
    const { id } = WORDS[n];
    if (typeof id === 'number') onProject(projectById(id));
    else onProduct(products.find(p => p.id === id)!);
  };
  const word = (n: number) => {
    const { word, id } = WORDS[n];
    const props = {
      'data-on': on === n || undefined,
      'aria-label': word,
      onPointerEnter: (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        touch.current.is = false;
        show(n);
      },
      onPointerLeave: (e: PointerEvent) => e.pointerType === 'mouse' && setOn(null),
      onPointerDown: (e: PointerEvent) => {
        touch.current = { is: e.pointerType !== 'mouse', again: on === n };
      },
      onFocus: () => !touch.current.is && show(n),
      onBlur: () => setOn(at => (at === n ? null : at)),
    };
    const ref = (el: HTMLElement | null) => {
      words.current[n] = el;
    };
    const letters = [...word].map((letter, i) => (
      <i key={i} aria-hidden>
        {letter === ' ' ? '\u00a0' : letter}
      </i>
    ));
    return (
      // The first tap plays the word, the second follows it.
      <span
        onClickCapture={e => {
          if (!touch.current.is || touch.current.again) return;
          e.preventDefault();
          e.stopPropagation();
          show(n);
        }}
      >
        {typeof id === 'number' ? (
          <ProjectLink ref={ref} id={id} {...props}>
            {letters}
          </ProjectLink>
        ) : (
          <button ref={ref} type='button' {...props}>
            {letters}
          </button>
        )}
      </span>
    );
  };
  const list = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => (
      <Fragment key={i}>
        {i > 0 && (i === count - 1 ? ' and ' : ', ')}
        {word(from + i)}
      </Fragment>
    ));

  return (
    <Tile area='intro'>
      <div ref={box} className='about-says' data-on={on !== null || undefined}>
        <h1>Santiago Mejia</h1>
        <p>
          Creative technologist in Toronto. I design {list(0, DESIGN.length)}. I build{' '}
          {list(DESIGN.length, CODE.length)}.
        </p>
        <canvas ref={canvas} aria-hidden />
      </div>
    </Tile>
  );
}
