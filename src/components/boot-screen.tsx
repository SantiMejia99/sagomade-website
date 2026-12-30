import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getProjectMedia, projectsArray } from '@/components/playground/grid-data';
import { setIntroShowing } from '@/lib/intro';
import '@/components/playground/playground.css';
import './boot-screen.css';

// Look, timing and words are the owner's call; change them here. All times in ms.
const BOOT = {
  darkMs: 260, // only a cursor
  headMs: 170, // between the opening lines
  projectMs: 62, // between projects, when they are already loaded
  waitMs: 4000, // a slow connection stops holding things up after this long
  pauseMs: 240, // before the prompt
  typeMs: 55, // per letter of the command
  holdMs: 700, // long enough to read the last line
  leaveMs: 520, // the void opens
  command: 'ENTER',
  hint: 'Move, drag or scroll anywhere.',
};

const pad = (n: number) => String(n).padStart(2, '0');
const label = (s: string) => `${s} `.padEnd(16, '.') + ' ';

/** Loads every project's still picture and reports each one as it arrives. */
function usePictures() {
  const loaded = useRef(new Set<number>());
  useEffect(() => {
    const set = loaded.current;
    const images = projectsArray.map((p, i) => {
      const image = new Image();
      image.onload = image.onerror = () => set.add(i);
      image.src = getProjectMedia(p.id)?.poster ?? '';
      return image;
    });
    return () => images.forEach(image => (image.onload = image.onerror = null));
  }, []);
  return loaded;
}

type Progress = { head: number; projects: number; ready: boolean; typed: number; leaving: boolean };
const START: Progress = { head: 0, projects: 0, ready: false, typed: 0, leaving: false };

/** The site starting up like a computer: it checks the screen, finds the projects one by one, then opens the void. */
export default function BootScreen({ onOpen, onDone }: { onOpen: () => void; onDone: () => void }) {
  const [at, setAt] = useState(START);
  const pictures = usePictures();

  // The logo and dock wait until the screen is gone.
  useEffect(() => {
    setIntroShowing(true);
    return () => setIntroShowing(false);
  }, []);

  const callbacks = useRef({ onOpen, onDone });
  useEffect(() => {
    callbacks.current = { onOpen, onDone };
  });

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = projectsArray.length;
    const began = performance.now();
    let state = START;
    let timer = 0;
    const show = (change: Partial<Progress>) => setAt((state = { ...state, ...change }));
    const next = (ms: number) => (timer = window.setTimeout(tick, ms));

    const leave = () => {
      if (state.leaving) return;
      clearTimeout(timer);
      show({ leaving: true });
      callbacks.current.onOpen();
      timer = window.setTimeout(() => callbacks.current.onDone(), BOOT.leaveMs);
    };

    function tick() {
      if (still) {
        // No typing, no scrolling: everything at once, long enough to read.
        if (state.ready) return leave();
        show({ head: 3, projects: count, ready: true, typed: BOOT.command.length });
        next(BOOT.holdMs * 2);
      } else if (state.head < 3) {
        show({ head: state.head + 1 });
        next(BOOT.headMs);
      } else if (state.projects < count) {
        const here = pictures.current.has(state.projects) || performance.now() - began > BOOT.waitMs;
        if (here) show({ projects: state.projects + 1 });
        next(here ? BOOT.projectMs : 30);
      } else if (!state.ready) {
        show({ ready: true });
        next(BOOT.pauseMs);
      } else if (state.typed < BOOT.command.length) {
        show({ typed: state.typed + 1 });
        next(state.typed === BOOT.command.length ? BOOT.holdMs : BOOT.typeMs);
      } else leave();
    }

    next(still ? 0 : BOOT.darkMs);
    // Anyone in a hurry can press anything.
    window.addEventListener('keydown', leave);
    window.addEventListener('pointerdown', leave);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', leave);
      window.removeEventListener('pointerdown', leave);
    };
  }, [pictures]);

  const count = projectsArray.length;
  const [screen] = useState(() => `${window.innerWidth} x ${window.innerHeight}`);
  const cursor = <span className='boot-cursor'>█</span>;

  return createPortal(
    <div className='boot' data-leaving={at.leaving ? '' : undefined} role='status' aria-label='Loading'>
      <div className='boot-text' aria-hidden='true'>
        {at.head > 0 && (
          <img className='boot-logo' src='/sago-logo-96.webp' alt='' width={264} height={96} draggable={false} />
        )}
        {at.head > 1 && (
          <p>
            <i>{label('Display')}</i>
            {screen}
          </p>
        )}
        {at.head > 2 && (
          <p>
            <i>{label('Projects')}</i>
            {pad(at.projects)}/{pad(count)}
          </p>
        )}
        {at.projects > 0 && (
          <ol>
            {projectsArray.slice(0, at.projects).map(p => (
              <li key={p.id}>
                <i>{pad(p.id)}</i>
                <span>{p.header}</span>
                <i>OK</i>
              </li>
            ))}
          </ol>
        )}
        {at.ready && (
          <>
            <p>
              <i>{label('Void')}</i>Open
            </p>
            <p className='boot-prompt'>
              <i>{'> '}</i>
              {BOOT.command.slice(0, at.typed)}
              {cursor}
            </p>
            {at.typed === BOOT.command.length && <p>{BOOT.hint}</p>}
          </>
        )}
        {!at.ready && <p>{cursor}</p>}
      </div>
    </div>,
    document.body
  );
}
