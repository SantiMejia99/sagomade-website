import {
  Component,
  Suspense,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import { projectsArray } from '@/components/playground/grid-data';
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
import { BOOT, pad, shouldBoot } from './use-boot';

// Timing and words are the owner's call; change them here. All times in ms. The opening (BOOT.leaveMs), the first lines
// on a shared link (BOOT.darkMs, BOOT.headMs) and the longest wait for a picture (BOOT.waitMs) are the boot screen's.
const LOAD = {
  darkMs: 120, // the dark comes in; the page changes as soon as it is opaque
  letterMs: 30, // per letter of the command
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
  useLayoutEffect(() => reportPage({ path, page: 'loading' }), [path]);
  return <div className='min-h-screen' />;
}

/** Sits after the page inside the same Suspense, so it mounts exactly when the page does. */
function Arrived({ path }: { path: string }) {
  useLayoutEffect(() => {
    const project = projectAt(path);
    if (project) markOpened(project.id);
    reportPage({ path, page: 'ready' });
  }, [path]);
  return null;
}

/** Where the current page goes. Give it the address as `key` too: a new page then loads here, not behind the old one. */
export class PageSlot extends Component<{ path: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    reportPage({ path: this.props.path, page: 'failed' });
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

/**
 * dark: over the page that was clicked. first: the site just opened on this page. quiet: only if the page keeps us waiting.
 */
type Opening = 'dark' | 'first' | 'quiet';

type Line = { name: string; value: string };

type Shown = {
  up: boolean;
  entering: boolean;
  head: number; // the boot screen's logo and Display line
  command: string;
  typeMs: number;
  lines: Line[];
  failed: boolean;
  leaving: boolean;
};

const PICTURE_WORD = { none: '', loading: '', ready: LOAD.ok, failed: LOAD.failed };

const isStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pageIs = (state: 'ready' | 'failed') => {
  const { path, page } = getPageStatus();
  return page === state && path === window.location.pathname;
};
const settled = () => pageIs('ready') || pageIs('failed');

const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Fn']);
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

type ScreenProps = { opening: Opening; go?: () => void | Promise<void>; onLeave: () => void; onDone: () => void };

/** One transition, from the dark coming in to the dark lifting. */
function Screen({ opening, go, onLeave, onDone }: ScreenProps) {
  const [at, setAt] = useState<Shown>(() => ({
    up: opening !== 'quiet',
    entering: opening === 'dark',
    head: 0,
    command: '',
    typeMs: 0,
    lines: [],
    failed: false,
    leaving: false,
  }));
  const callbacks = useRef({ go, onLeave, onDone });
  useEffect(() => {
    callbacks.current = { go, onLeave, onDone };
  });
  const events = useRef<{ opaque?: () => void; tap?: (e: React.MouseEvent) => void }>({});

  useEffect(() => {
    const still = isStill();
    const began = performance.now();
    let over = false;
    let opaque = false;
    let hurry = false;
    let visible = opening !== 'quiet';
    let failed = false;
    let retry = false;
    const show = (change: Partial<Shown>) => {
      if (!over) setAt(shown => ({ ...shown, ...change }));
    };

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
      callbacks.current.onLeave();
      if (!still) await until(() => false, BOOT.leaveMs);
      callbacks.current.onDone();
    };

    const play = async () => {
      if (opening === 'dark') await until(() => opaque, LOAD.darkMs * 3);
      // Once only, also when React runs this effect twice in development.
      const change = callbacks.current.go;
      callbacks.current.go = undefined;
      try {
        await change?.();
      } catch (error) {
        console.error(error); // still on the old page, which is a usable one
      }
      if (over) return;

      const path = window.location.pathname;
      const project = projectAt(path);
      const isNew = project !== undefined && !wasOpened(project.id);
      const name = project ? `${LOAD.open} ${project.header}` : LOAD.pages[path];
      const command = name ?? (path.startsWith('/projects/') ? LOAD.otherProject : LOAD.otherPage);
      const facts: Line[] = isNew
        ? [
            { name: LOAD.project, value: `${pad(project.id)}/${pad(projectsArray.length)}` },
            { name: LOAD.year, value: project.type },
          ]
        : [];
      const typeMs = Math.min(isNew ? LOAD.typeMs : LOAD.againTypeMs, command.length * LOAD.letterMs);

      if (opening === 'quiet') {
        await until(settled, LOAD.quietMs);
        if (pageIs('ready')) {
          callbacks.current.onLeave();
          return callbacks.current.onDone();
        }
        visible = true;
        show({ up: true });
      }

      if (path === '/' && !still && shouldBoot()) {
        // The boot screen is about to take over, so no words here.
        show({ entering: false });
        await until(settled);
        if (document.querySelectorAll('.boot').length > 1) {
          callbacks.current.onLeave();
          return callbacks.current.onDone();
        }
        if (pageIs('ready')) return leave();
      }

      if (opening === 'first' && isNew && visitStartsHere) {
        await pause(BOOT.darkMs);
        show({ head: 1 });
        await pause(BOOT.headMs);
        show({ head: 2 });
        await pause(BOOT.headMs);
      }

      show({ entering: false, command, typeMs: still || hurry ? 0 : typeMs });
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
        return leave(); // the visitor went back
      }

      if (isNew) {
        const mounted = [...facts, { name: LOAD.page, value: LOAD.ok }];
        const picture = () => getPageStatus().picture;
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
      if (!visible || e.ctrlKey || e.metaKey || e.altKey || MODIFIERS.has(e.key)) return;
      // The key is for the screen, not for whatever has focus under it.
      if (SCROLLS_OR_CLICKS.test(e.key)) e.preventDefault();
      if (!e.repeat && e.timeStamp > began) press();
    };
    const onBack = () => {
      hurry = true;
      recheck();
    };
    events.current = {
      opaque: () => {
        opaque = true;
        recheck();
      },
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
  }, [opening]);

  if (!at.up) return null;

  return createPortal(
    <div
      className='boot boot-load'
      data-entering={at.entering ? '' : undefined}
      data-leaving={at.leaving ? '' : undefined}
      style={at.entering ? { animationDuration: `${LOAD.darkMs}ms` } : undefined}
      role='status'
      aria-label={at.failed ? `${LOAD.failed}. ${LOAD.retry}` : 'Loading'}
      ref={holdPage}
      onAnimationEnd={e => {
        if (e.target === e.currentTarget) events.current.opaque?.();
      }}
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
    </div>,
    document.body
  );
}

export interface LoadingScreenHandle {
  /** Opens a page under the dark: `fn` changes the address. Ignored while another page is still opening. */
  navigate: (fn: () => void | Promise<void>, color?: string) => void;
  /** Whether the screen is up, until it has fully lifted. */
  isShowing: () => boolean;
}

/** Runs one screen at a time: when a page is opened through the handle, and when a page's code keeps us waiting. */
export default function LoadingScreen({ ref }: { ref: Ref<LoadingScreenHandle> }) {
  const [screen, setScreen] = useState<{ n: number; opening: Opening; go?: () => void | Promise<void> } | null>(null);
  const stage = useRef<'idle' | 'busy' | 'lifting'>('idle');
  const start = useRef((opening: Opening, go?: () => void | Promise<void>) => {
    if (stage.current === 'busy') return;
    stage.current = 'busy';
    setScreen(last => ({ n: (last?.n ?? 0) + 1, opening, go }));
  }).current;

  useImperativeHandle(
    ref,
    () => ({
      navigate: go => start(isStill() ? 'quiet' : 'dark', go),
      isShowing: () => stage.current !== 'idle',
    }),
    [start]
  );

  // A page that is not there yet, or never will be: the site just opened on it, or back, forward or a plain link led to it.
  useLayoutEffect(() => {
    const check = (opening: Opening) => {
      if (getPageStatus().page !== 'ready') start(opening);
    };
    check(isStill() ? 'quiet' : 'first');
    return onPageStatus(() => check('quiet'));
  }, [start]);

  if (!screen) return null;
  return (
    <Screen
      key={screen.n}
      opening={screen.opening}
      go={screen.go}
      onLeave={() => (stage.current = 'lifting')}
      onDone={() => {
        stage.current = 'idle';
        setScreen(null);
      }}
    />
  );
}
