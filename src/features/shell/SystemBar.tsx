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
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type Transition } from 'motion/react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import Logo from './Logo';
import { pagePath, STRIP } from './bar-path';
import { BAR, MARK, PHONE_MAX } from './layout';

/** How long the logo's hover takes to run through all four letters. */
const LOGO_MS = 500;

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';
const HINT = `/ Search ${SHORTCUT}`;

const subscribeResize = (notify: () => void) => {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
};
const useWindowWidth = () => useSyncExternalStore(subscribeResize, () => window.innerWidth);

type Props = {
  logoRef: RefObject<HTMLDivElement | null>;
  dockRef: RefObject<HTMLElement | null>;
  /** The address of the page on screen. */
  path: string;
  awake: boolean;
  onGo: (path: string) => void;
  onSearch: () => void;
};

/**
 * The logo and the dock, each growing out of its own corner of the screen. They shrink toward their corners at rest and
 * never leave. One path cuts both out of the page and draws the hairline around them.
 */
export default function SystemBar({ logoRef, dockRef, path, awake, onGo, onSearch }: Props) {
  const width = useWindowWidth();
  const reduced = useReducedMotion();
  const [widths, setWidths] = useState({ logo: 0, dock: 0 });
  const [placed, setPlaced] = useState(false);
  const pressed = useRef<HTMLElement | null>(null);

  // The drawing follows the width of the logo and dock, which changes when the font arrives.
  useLayoutEffect(() => {
    const logo = logoRef.current!;
    const dock = dockRef.current!;
    const measure = () => setWidths({ logo: logo.offsetWidth, dock: dock.offsetWidth });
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
  const mark = phone ? MARK.phone : MARK.desktop;
  const markRest = MARK.rest / (mark.height * BAR.restScale);
  const use = useMotionValue(1);
  const still = reduced || !placed;
  useEffect(() => {
    const spring: Transition = still ? { duration: 0 } : { type: 'spring', duration: awake ? 0.6 : 0.9, bounce: 0 };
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
    const logoTo = 2 * side.get() + (widths.logo - mark.width * (1 - markScale.get())) * size;
    const dockFrom = width - 2 * side.get() - widths.dock * size;
    return pagePath(width, logoTo, dockFrom, 2 * y.get() + BAR.height * size, 10 + 6 * use.get());
  });
  const surround = useTransform(page, d => `M-1 -1H${width + 1}V${2 * STRIP}H-1Z${d}`);
  const lineOpacity = useTransform(use, u => 0.45 + 0.55 * u);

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

  // Real links, so that opening in a new tab works; a plain click goes through the page transition.
  const go = (to: string) => (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onGo(to);
  };

  return (
    <header className='shell-root' data-awake={awake || undefined}>
      <svg className='shell-line' width={width} height={STRIP} aria-hidden>
        <motion.path d={surround} fillRule='evenodd' className='shell-surround' />
        <motion.path d={page} className='shell-hairline' style={{ opacity: lineOpacity }} />
      </svg>

      <motion.div ref={logoRef} className='shell-bar shell-logo' style={{ left: 0, x: side, y, scale }} {...pressing}>
        <Link
          to='/'
          className='shell-btn'
          aria-label='Sago Made, home'
          aria-current={path === '/' ? 'page' : undefined}
          draggable={false}
          onClick={go('/')}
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
        <Link
          to='/about'
          className='shell-btn'
          aria-current={path === '/about' ? 'page' : undefined}
          draggable={false}
          onClick={go('/about')}
        >
          About
        </Link>
        <button
          type='button'
          className='shell-btn'
          aria-label='Search projects and pages'
          aria-keyshortcuts='Meta+K Control+K'
          onClick={onSearch}
        >
          <Search aria-hidden />
        </button>
        <span className='shell-hint' style={{ '--n': HINT.length } as React.CSSProperties} aria-hidden>
          {HINT}
        </span>
      </motion.nav>
    </header>
  );
}
