import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type RefObject,
} from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Transition,
} from 'motion/react';
import { Link } from 'react-router-dom';
import { Mail, Minimize2, Minus, Search, X } from 'lucide-react';
import Logo from './Logo';
import { pagePath, STRIP } from './bar-path';
import { BAR, MARK, PHONE_MAX } from './layout';
import { nameOf } from './names';
import { HOME, type Leave } from './pages-state';
import { thumbFor } from './thumbs';
import { isKnownPage } from './use-pages';

/** How long the logo's hover takes to run through all four letters. */
const LOGO_MS = 500;

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';

const subscribeResize = (notify: () => void) => {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
};
const useWindowWidth = () => useSyncExternalStore(subscribeResize, () => window.innerWidth);

type Props = {
  logoRef: RefObject<HTMLDivElement | null>;
  dockRef: RefObject<HTMLElement | null>;
  /** The page in front, or null for the home. */
  front: string | null;
  open: readonly string[];
  awake: boolean;
  onLogo: () => void;
  onGo: (path: string) => void;
  onPutAway: (how: Leave['how']) => void;
  /** Makes the front page a small window. Undefined where there is no room for one. */
  onShrink?: () => void;
  /** The page in front is a small window, with its own buttons. */
  windowed: boolean;
  onSearch: () => void;
};

/**
 * The logo and the dock with the open pages, each growing out of its own corner of the screen. They shrink toward their corners at rest and
 * never leave. One path cuts both out of the page and draws the hairline around them.
 */
export default function SystemBar({
  logoRef,
  dockRef,
  front,
  open,
  awake,
  onLogo,
  onGo,
  onPutAway,
  onShrink,
  windowed,
  onSearch,
}: Props) {
  const width = useWindowWidth();
  const reduced = useReducedMotion();
  const [widths, setWidths] = useState({ logo: 0, dock: 0, fixed: 0 });
  const [placed, setPlaced] = useState(false);
  const pressed = useRef<HTMLElement | null>(null);

  // The drawing follows the width of the logo and dock, which changes with the open pages and when the font arrives.
  useLayoutEffect(() => {
    const logo = logoRef.current!;
    const dock = dockRef.current!;
    const measure = () => {
      const tray = dock.querySelector<HTMLElement>('.shell-tray')?.offsetWidth ?? 0;
      setWidths({ logo: logo.offsetWidth, dock: dock.offsetWidth, fixed: dock.offsetWidth - tray });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(logo);
    observer.observe(dock);
    const frame = requestAnimationFrame(() => setPlaced(true));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [logoRef, dockRef]);

  // One value from resting (0) to in use (1) drives size, position and the drawing, so they cannot drift apart.
  const phone = width <= PHONE_MAX;
  const { edge, restEdge } = phone ? BAR.phone : BAR.desktop;
  // The dock stops short of the logo. Past that the open pages scroll inside it, always whole pictures.
  const room = width - 2 * edge - widths.logo - BAR.apart - widths.fixed;
  const trayMax = Math.max(1, Math.floor(room / BAR.step)) * BAR.step;
  const markRest = MARK.rest / (MARK.height * BAR.restScale);
  const use = useMotionValue(1);
  const still = reduced || !placed;
  useEffect(() => {
    const spring: Transition = still ? { duration: 0 } : { type: 'spring', duration: awake ? 0.7 : 0.9, bounce: 0 };
    const running = animate(use, awake ? 1 : 0, spring);
    return () => running.stop();
  }, [awake, still, use]);

  const scale = useTransform(use, u => BAR.restScale + (1 - BAR.restScale) * u);
  const markScale = useTransform(use, u => markRest + (1 - markRest) * u);
  const y = useTransform(use, u => BAR.restY + (BAR.y - BAR.restY) * u);
  const side = useTransform(use, u => restEdge + (edge - restEdge) * u);
  const dockX = useTransform(side, s => -s);
  const page = useTransform(() => {
    const size = scale.get();
    const logoTo = 2 * side.get() + (widths.logo - MARK.width * (1 - markScale.get())) * size;
    const dockFrom = width - 2 * side.get() - widths.dock * size;
    return pagePath(width, logoTo, dockFrom, 2 * y.get() + BAR.height * size, 10 + 6 * use.get());
  });
  const surround = useTransform(page, d => `M-1 -1H${width + 1}V${2 * STRIP}H-1Z${d}`);
  const lineOpacity = useTransform(use, u => 0.45 + 0.55 * u);

  // The names of the buttons without text, under the one pointed at.
  const [hint, setHint] = useState<{ text: string; right: number } | null>(null);
  const showHint = (text: string, el: Element) => {
    const dock = dockRef.current!.getBoundingClientRect();
    setHint({ text: `/ ${text}`, right: (dock.right - el.getBoundingClientRect().right) / scale.get() });
  };
  const named = (text: string) => ({
    onPointerEnter: (e: React.PointerEvent) => e.pointerType !== 'touch' && showHint(text, e.currentTarget),
    onPointerLeave: () => setHint(null),
    onFocus: (e: React.FocusEvent) => e.currentTarget.matches(':focus-visible') && showHint(text, e.currentTarget),
    onBlur: () => setHint(null),
  });
  // The button it belonged to may be gone.
  useEffect(() => setHint(null), [front, open, windowed]);

  // Keeps the picture of the page in front in sight, also once a new one has grown to its size.
  const showFront = useCallback(() => {
    dockRef.current
      ?.querySelector('.shell-tray [aria-current]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }, [dockRef]);
  useEffect(showFront, [front, showFront]);

  const grow = {
    initial: reduced ? { opacity: 0 } : { opacity: 0, width: 0 },
    animate: reduced ? { opacity: 1 } : { opacity: 1, width: 'auto' },
    exit: reduced ? { opacity: 0 } : { opacity: 0, width: 0 },
    transition: { duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] as const },
  };

  // The logo's effect always gets to finish, however short the hover.
  const [logoOn, setLogoOn] = useState(false);
  const logoSince = useRef(0);
  const logoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const logoStart = useCallback(() => {
    clearTimeout(logoTimer.current);
    logoSince.current = performance.now();
    setLogoOn(true);
  }, []);
  const logoStop = useCallback(() => {
    clearTimeout(logoTimer.current);
    const left = logoSince.current + LOGO_MS - performance.now();
    logoTimer.current = setTimeout(() => setLogoOn(false), Math.max(0, left));
  }, []);
  useEffect(() => () => clearTimeout(logoTimer.current), []);

  // The bar may still be growing, so that the release lands beside the button that was pressed. Honour the press.
  const pressing = {
    onPointerDownCapture: (e: React.PointerEvent) => {
      pressed.current = (e.target as Element).closest<HTMLElement>('.shell-btn');
    },
    onClickCapture: (e: MouseEvent) => {
      const button = pressed.current;
      pressed.current = null;
      if (!button || button.contains(e.target as Node)) return;
      e.stopPropagation();
      button.click();
    },
  };

  // Real links, so that opening in a new tab works.
  const go =
    (to: string, act: () => void = () => onGo(to)) =>
    (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      act();
    };
  const pictures = phone ? [] : open.filter(path => path !== '/about');

  return (
    <header className='shell-root' data-awake={awake || undefined}>
      <svg className='shell-line' width={width} height={STRIP} aria-hidden>
        <motion.path d={surround} fillRule='evenodd' className='shell-surround' />
        <motion.path d={page} className='shell-hairline' style={{ opacity: lineOpacity }} />
      </svg>

      <motion.div ref={logoRef} className='shell-bar shell-logo' style={{ left: 0, x: side, y, scale }} {...pressing}>
        <Link
          to={HOME}
          className='shell-btn'
          aria-label='Sago Made, home'
          aria-current={front === null ? 'page' : undefined}
          draggable={false}
          onClick={go(HOME, onLogo)}
          onPointerEnter={e => e.pointerType !== 'touch' && logoStart()}
          onPointerLeave={logoStop}
          onFocus={e => e.currentTarget.matches(':focus-visible') && logoStart()}
          onBlur={logoStop}
        >
          <motion.span className='shell-mark' style={{ scale: markScale }}>
            <Logo on={logoOn} />
          </motion.span>
        </Link>
      </motion.div>

      <motion.nav
        ref={dockRef}
        aria-label='Main'
        className='shell-bar shell-dock'
        style={{ right: 0, x: dockX, y, scale }}
        {...pressing}
      >
        <AnimatePresence initial={false}>
          {front !== null && !windowed && (
            <motion.div key='controls' className='shell-controls' {...grow}>
              {!phone && isKnownPage(front) && (
                <button
                  type='button'
                  className='shell-btn'
                  aria-label={`Minimise ${nameOf(front)}`}
                  onClick={() => onPutAway('minimise')}
                  {...named('Minimise')}
                >
                  <Minus aria-hidden />
                </button>
              )}
              {onShrink && isKnownPage(front) && (
                <button
                  type='button'
                  className='shell-btn'
                  aria-label={`Make ${nameOf(front)} smaller`}
                  onClick={onShrink}
                  {...named('Make smaller')}
                >
                  <Minimize2 aria-hidden />
                </button>
              )}
              <button
                type='button'
                className='shell-btn'
                aria-label={`Close ${nameOf(front)}`}
                onClick={() => onPutAway('close')}
                {...named('Close')}
              >
                <X aria-hidden />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <Link
          to='/about'
          className='shell-btn'
          data-page='/about'
          aria-current={front === '/about' ? 'page' : undefined}
          draggable={false}
          onClick={go('/about')}
        >
          About
        </Link>
        <ul className='shell-tray' aria-label='Open pages' style={{ maxWidth: trayMax }}>
          <AnimatePresence initial={false}>
            {pictures.map(path => {
              const thumb = thumbFor(path);
              return (
                <motion.li key={path} {...grow} onAnimationComplete={showFront}>
                  <Link
                    to={path}
                    className='shell-btn shell-thumb'
                    data-page={path}
                    aria-label={nameOf(path)}
                    aria-current={front === path ? 'page' : undefined}
                    draggable={false}
                    onClick={go(path)}
                    {...named(nameOf(path))}
                  >
                    {thumb ? <img src={thumb} alt='' width={28} height={28} draggable={false} /> : <Mail aria-hidden />}
                  </Link>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        <button
          type='button'
          className='shell-btn'
          data-search
          aria-label='Search projects and pages'
          aria-keyshortcuts='Meta+K Control+K'
          onClick={onSearch}
          {...named(`Search ${SHORTCUT}`)}
        >
          <Search aria-hidden />
        </button>
        {hint && awake && (
          <span
            key={hint.text}
            className='shell-hint'
            style={{ right: hint.right, '--n': hint.text.length } as React.CSSProperties}
            aria-hidden
          >
            {hint.text}
          </span>
        )}
      </motion.nav>
    </header>
  );
}
