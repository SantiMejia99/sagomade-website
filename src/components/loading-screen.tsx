import { Component, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { projectsArray } from '@/components/playground/grid-data';
import type { Opening } from '@/features/shell/layers';
import '@/components/playground/playground.css';
import { BootCursor, BootDisplay, BootLine, BootLogo } from './boot-screen';
import './boot-screen.css';
import {
  getPageStatus,
  markOpened,
  onPageStatus,
  projectAt,
  reportPage,
  visitStartsHere,
  wasOpened,
} from './page-loading';
import { BOOT, pad } from './use-boot';

// Timing and words are the owner's call; change them here. All times in ms. The opening (BOOT.leaveMs), the first lines
// on a shared link (BOOT.darkMs, BOOT.headMs) and the longest wait for a picture (BOOT.waitMs) are the boot screen's.
const LOAD = {
  letterMs: 30, // per letter of the command, which types itself while the page grows
  typeMs: 260, // but the whole command never takes longer than this
  lineMs: 60, // between the lines
  holdMs: 120, // after the last line, before the dark lifts
  againTypeMs: 160, // the same two when only the command line shows
  againHoldMs: 80,
  quietMs: 200, // reduced motion, back, forward and plain links: a page this quick shows no screen at all
  tapMs: 300, // a tap this soon belongs to the click that opened the page
  open: 'Open', // followed by the project's title
  pages: { '/': 'Home', '/about': 'About', '/contact': 'Contact' } as Record<string, string | undefined>,
  otherProject: 'Open project', // an address with no such project
  otherPage: 'Open page',
  project: 'Project',
  year: 'Year',
  page: 'Page',
  picture: 'Picture',
  ok: 'OK',
  failed: 'Not loaded',
  retry: 'Press any key to try again',
};

// --- The page ------------------------------------------------------------------------------------------------------

function Waiting({ path }: { path: string }) {
  useLayoutEffect(() => reportPage(path, { page: 'loading' }), [path]);
  return <div className='min-h-screen' />;
}

/** Sits after the page inside the same Suspense, so it mounts exactly when the page does. */
function Arrived({ path }: { path: string }) {
  useLayoutEffect(() => {
    const project = projectAt(path);
    if (project) markOpened(project.id);
    reportPage(path, { page: 'ready' });
  }, [path]);
  return null;
}

/** Where a page goes: reports when it is there, and when it cannot be loaded. */
export class PageSlot extends Component<{ path: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    reportPage(this.props.path, { page: 'failed' });
  }

  render() {
    const { path, children } = this.props;
    if (this.state.failed) return <div className='min-h-screen' />;
    return (
      <Suspense fallback={<Waiting path={path} />}>
        {children}
        <Arrived path={path} />
      </Suspense>
    );
  }
}

// --- The screen ----------------------------------------------------------------------------------------------------

type Line = { name: string; value: string };

type Shown = {
  up: boolean;
  head: number; // the boot screen's logo and Display line
  command: string;
  typeMs: number;
  lines: Line[];
  failed: boolean;
  leaving: boolean;
};

const PICTURE_WORD = { none: '', loading: '', ready: LOAD.ok, failed: LOAD.failed };

const isStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Keys pressed on the logo and dock are theirs: they stay in reach while a page loads. */
const inBar = (e: Event) => e.target instanceof Element && e.target.closest('.shell-root') !== null;

// Escape puts the page away.
const NOT_FOR_US = new Set(['Escape', 'Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Fn']);
const SCROLLS_OR_CLICKS = /^( |Enter|Home|End|Arrow.+|Page.+)$/;

/** The page underneath keeps its place while the screen covers it. */
function holdPage(el: HTMLElement | null) {
  const stop = (e: WheelEvent) => e.preventDefault();
  el?.addEventListener('wheel', stop, { passive: false });
  return () => el?.removeEventListener('wheel', stop);
}

/**
 * The command, letter by letter. The letters go straight into the page: a React update for each would keep restarting the
 * rendering of the page that is loading underneath.
 */
function Command({ text, ms, spaced, cursor }: { text: string; ms: number; spaced: boolean; cursor: boolean }) {
  const typed = useRef<HTMLSpanElement>(null);
  const rest = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const began = performance.now();
    let timer = 0;
    const write = () => {
      const part = ms > 0 ? Math.min(1, (performance.now() - began) / ms) : 1;
      const letters = Math.floor(part * text.length);
      if (typed.current) typed.current.textContent = text.slice(0, letters);
      if (rest.current) rest.current.textContent = text.slice(letters);
      if (part < 1) timer = window.setTimeout(write, 16);
    };
    write();
    return () => clearTimeout(timer);
  }, [text, ms]);

  return (
    <p className={spaced ? 'boot-command boot-prompt' : 'boot-command'}>
      <i>{'> '}</i>
      <span ref={typed} />
      {cursor && <BootCursor />}
      <span ref={rest} />
    </p>
  );
}

type ScreenProps = {
  path: string;
  /**
   * dark: on the page that comes in, and part of it. first: the site just opened on this page. quiet: only if the page keeps
   * us waiting. The last two cover the whole screen.
   */
  opening: Opening;
  /** The page is in front, and in place. */
  front: boolean;
  landed: boolean;
  onDone: () => void;
};

/** One opening, from the first letter to the dark lifting. */
function Screen({ path, opening, front, landed, onDone }: ScreenProps) {
  const [at, setAt] = useState<Shown>(() => ({
    up: opening !== 'quiet',
    head: 0,
    command: '',
    typeMs: 0,
    lines: [],
    failed: false,
    leaving: false,
  }));
  // Asked before the page is there, which counts it as opened.
  const [isNew] = useState(() => {
    const project = projectAt(path);
    return project !== undefined && !wasOpened(project.id);
  });
  const now = useRef({ front, landed, onDone });
  const events = useRef<{ changed?: () => void; tap?: (e: React.MouseEvent) => void }>({});
  useEffect(() => {
    now.current = { front, landed, onDone };
    events.current.changed?.();
  });

  useEffect(() => {
    const still = isStill();
    const began = performance.now();
    let over = false;
    let hurry = false;
    let visible = opening !== 'quiet';
    let failed = false;
    let retry = false;
    const show = (change: Partial<Shown>) => {
      if (!over) setAt(shown => ({ ...shown, ...change }));
    };

    const pageIs = (state: 'ready' | 'failed') => getPageStatus(path).page === state;
    const settled = () => pageIs('ready') || pageIs('failed');

    // Everything below waits with these two: for something to become true, for a time, or for whichever is first.
    const checks = new Set<() => void>();
    const recheck = () => checks.forEach(check => check());
    const until = (test: () => boolean, ms?: number) =>
      new Promise<void>(resolve => {
        let timer = 0;
        const finish = () => {
          clearTimeout(timer);
          checks.delete(check);
          if (!over) resolve();
        };
        const check = () => {
          if (test()) finish();
        };
        checks.add(check);
        if (ms !== undefined) timer = window.setTimeout(finish, ms);
        check();
      });
    const pause = (ms: number) => until(() => still || hurry, ms);

    const leave = async () => {
      show({ leaving: true });
      if (!still) await until(() => false, BOOT.leaveMs);
      now.current.onDone();
    };

    const play = async () => {
      const project = projectAt(path);
      const name = project ? `${LOAD.open} ${project.header}` : LOAD.pages[path];
      const command = name ?? (path.startsWith('/projects/') ? LOAD.otherProject : LOAD.otherPage);
      const facts: Line[] =
        isNew && project
          ? [
              { name: LOAD.project, value: `${pad(project.id)}/${pad(projectsArray.length)}` },
              { name: LOAD.year, value: project.type },
            ]
          : [];
      const typeMs = Math.min(isNew ? LOAD.typeMs : LOAD.againTypeMs, command.length * LOAD.letterMs);

      if (opening === 'quiet') {
        await until(settled, LOAD.quietMs);
        if (pageIs('ready')) return now.current.onDone();
        visible = true;
        show({ up: true });
      }

      if (opening === 'first' && isNew && visitStartsHere) {
        await pause(BOOT.darkMs);
        show({ head: 1 });
        await pause(BOOT.headMs);
        show({ head: 2 });
        await pause(BOOT.headMs);
      }

      show({ command, typeMs: still || hurry ? 0 : typeMs });
      await pause(typeMs);
      if (isNew) {
        show({ lines: facts.slice(0, 1) });
        await pause(LOAD.lineMs);
        show({ lines: facts });
        await pause(LOAD.lineMs);
        const page = { name: LOAD.page, value: pageIs('ready') ? LOAD.ok : '' };
        // With reduced motion the text is there at once, so its last line is too.
        show({ lines: still ? [...facts, page, { name: LOAD.picture, value: '' }] : [...facts, page] });
      }

      await until(settled);
      if (pageIs('failed')) {
        failed = true;
        show({ lines: [...facts, { name: LOAD.page, value: LOAD.failed }], failed: true });
        await until(() => retry || pageIs('ready'));
        if (retry) return window.location.reload();
        return leave();
      }

      if (isNew) {
        const mounted = [...facts, { name: LOAD.page, value: LOAD.ok }];
        const picture = () => getPageStatus(path).picture;
        const withPicture = () => [...mounted, { name: LOAD.picture, value: PICTURE_WORD[picture()] }];
        if (!still) show({ lines: mounted });
        await pause(LOAD.lineMs);
        if (picture() !== 'none') {
          show({ lines: withPicture() });
          await until(() => hurry || picture() !== 'loading', BOOT.waitMs);
          show({ lines: withPicture() });
        }
      }
      await pause(isNew ? LOAD.holdMs : LOAD.againHoldMs);
      await until(() => now.current.landed);
      return leave();
    };

    const press = () => {
      if (failed) retry = true;
      else {
        hurry = true;
        show({ typeMs: 0 });
      }
      recheck();
    };
    const onKey = (e: KeyboardEvent) => {
      if (!visible || !now.current.front || inBar(e)) return;
      if (e.ctrlKey || e.metaKey || e.altKey || NOT_FOR_US.has(e.key)) return;
      // The key is for the screen, not for whatever has focus under it.
      if (SCROLLS_OR_CLICKS.test(e.key)) e.preventDefault();
      if (!e.repeat && e.timeStamp > began) press();
    };
    const onBack = () => {
      hurry = true;
      recheck();
    };
    events.current = {
      changed: recheck,
      tap: e => {
        // The second half of a double click is not a wish to skip.
        const early = opening === 'dark' && performance.now() - began < LOAD.tapMs;
        if (!early && e.detail !== 2) press();
      },
    };

    const unsubscribe = onPageStatus(recheck);
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onBack);
    void play();
    return () => {
      over = true;
      unsubscribe();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onBack);
    };
  }, [path, opening, isNew]);

  if (!at.up) return null;

  const screen = (
    <div
      className='boot boot-load'
      data-in-page={opening === 'dark' ? '' : undefined}
      data-leaving={at.leaving ? '' : undefined}
      role='status'
      aria-label={at.failed ? `${LOAD.failed}. ${LOAD.retry}` : 'Loading'}
      ref={holdPage}
      onClick={e => events.current.tap?.(e)}
    >
      <div className='boot-text' aria-hidden='true'>
        {at.head > 0 && <BootLogo />}
        {at.head > 1 && <BootDisplay />}
        {opening === 'first' && !at.command && (
          <p>
            <BootCursor />
          </p>
        )}
        {at.command && <Command text={at.command} ms={at.typeMs} spaced={at.head > 0} cursor={at.lines.length === 0} />}
        {at.lines.map(({ name, value }, i) => (
          <BootLine key={name} name={name}>
            {value}
            {i === at.lines.length - 1 && !at.failed && <BootCursor />}
          </BootLine>
        ))}
        {at.failed && (
          <p className='boot-prompt'>
            <i>{'> '}</i>
            {LOAD.retry}
            <BootCursor />
          </p>
        )}
      </div>
    </div>
  );
  return opening === 'dark' ? screen : createPortal(screen, document.body);
}

type PageScreenProps = Omit<ScreenProps, 'opening' | 'onDone'> & { opening?: Opening; away: boolean };

/** The loading screen of one page: when it opens, and later whenever its code keeps us waiting while it is in front. */
export function PageScreen({ path, front, landed, away, opening }: PageScreenProps) {
  const [screen, setScreen] = useState<{ n: number; opening: Opening } | null>(() =>
    opening ? { n: 0, opening } : null
  );
  const count = useRef(0);
  if (away && screen) setScreen(null);

  useLayoutEffect(() => {
    if (!front) return;
    const check = () => {
      if (getPageStatus(path).page !== 'ready') setScreen(s => s ?? { n: ++count.current, opening: 'quiet' });
    };
    check();
    return onPageStatus(check);
  }, [front, path]);

  if (!screen) return null;
  return (
    <Screen
      key={screen.n}
      path={path}
      opening={screen.opening}
      front={front}
      landed={landed}
      onDone={() => setScreen(null)}
    />
  );
}
