import * as React from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react';
import { usePageScroller } from '@/lib/page-scroller';
import { cn } from '@/lib/utils';

export interface Chapter {
  /** Stable, unique identifier for the chapter. */
  id: string;
  /** Bold heading shown at the top of the preview card, and alone in the compact label. */
  title: string;
  /** Supporting copy shown under the title (clamped to three lines). */
  description?: React.ReactNode;
  /** Small muted label rendered above the title (e.g. a timestamp or step no.). */
  meta?: React.ReactNode;
}

export interface ChapterScrubberProps {
  /** Chapters rendered top-to-bottom, one uniform tick each. */
  chapters: Chapter[];
  /** Which side the preview card opens toward. Auto-flips near an edge of the page. Default `"right"`. */
  side?: 'left' | 'right';
  /** Length a tick reaches at the crest of the magnification, in pixels. Default `56`. */
  peakLength?: number;
  /** Resting length of every tick, in pixels. Keep it small. Default `14`. */
  restLength?: number;
  /** Height of each row in pixels; the gap between ticks. Smaller = denser. Default `10`. */
  rowHeight?: number;
  /** Radius of the magnification wave, in rows — how far the rise reaches from the pointer. Default `4`. */
  radius?: number;
  /** Marks one chapter as the persistent "current" position (e.g. where an agent is now). */
  currentIndex?: number;
  /**
   * Content the full preview card must not cover. When the card doesn't fit between the rail
   * and this element, a compact label with only the title shows instead. Default: always the full card.
   */
  contentRef?: React.RefObject<HTMLElement | null>;
  /** Fires when the active (hovered/focused) chapter changes. */
  onActiveChange?: (chapter: Chapter | null, index: number) => void;
  /** Fires when a chapter is chosen via click, Enter or Space. */
  onSelect?: (chapter: Chapter, index: number) => void;
  /** Accessible name for the rail. Default `"Chapters"`. */
  label?: string;
  className?: string;
}

const CARD_WIDTH = 260;
const GAP = 12;
// Clear space kept between the full card and the content beside it.
const CONTENT_MARGIN = 16;
// Tight, near-critically-damped spring: tracks the cursor with almost no lag
// and never overshoots — the wave feels attached to the pointer.
const POINTER_SPRING = { stiffness: 700, damping: 52, mass: 0.5 };
// Softer spring for the rise/settle so the wave swells and relaxes gracefully.
const STRENGTH_SPRING = { stiffness: 260, damping: 30, mass: 0.6 };

/**
 * Bone ink on the portfolio's #0d0d0d canvas. Semantic tokens such as
 * `bg-foreground` are not mapped in this project's Tailwind theme, so the
 * rail uses the same off-white the nav focus ring uses.
 */
const TICK_COLOR = 'bg-[#f4efe9]';

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

// Raised-cosine bump: 1 at the crest, 0 beyond the radius, with zero slope at
// both ends so the wave has no seams — the source of the buttery falloff.
function bump(distance: number, radius: number) {
  if (distance >= radius) return 0;
  return 0.5 * (1 + Math.cos((Math.PI * distance) / radius));
}

interface TickProps {
  index: number;
  pointer: MotionValue<number>;
  strength: MotionValue<number>;
  radius: number;
  restLength: number;
  peakLength: number;
  isCurrent: boolean;
}

const Tick = React.memo(function Tick({
  index,
  pointer,
  strength,
  radius,
  restLength,
  peakLength,
  isCurrent,
}: TickProps) {
  const width = useTransform(() => {
    const rise = strength.get() * bump(Math.abs(index - pointer.get()), radius);
    return restLength + rise * (peakLength - restLength);
  });
  const opacity = useTransform(() => {
    const rise = strength.get() * bump(Math.abs(index - pointer.get()), radius);
    const base = isCurrent ? 0.7 : 0.28;
    return base + rise * (1 - base);
  });
  const scaleY = useTransform(() => {
    const rise = strength.get() * bump(Math.abs(index - pointer.get()), radius);
    // Only a slight thickening at the crest (2px -> ~2.8px); the length change
    // carries the rise, thickness is a quiet secondary cue.
    return 1 + rise * 0.4;
  });

  return (
    <motion.span
      aria-hidden='true'
      style={{ width, opacity, scaleY }}
      className={cn('block h-[2px] rounded-full', TICK_COLOR)}
    />
  );
});

/**
 * A vertical chapter rail. One tick per chapter; the ticks nearest the pointer
 * lengthen in a raised-cosine wave, and a preview card (or a compact title label,
 * when `contentRef` leaves no room for the card) follows the crest.
 */
export function ChapterScrubber({
  chapters,
  side = 'right',
  peakLength = 56,
  restLength = 14,
  rowHeight = 10,
  radius = 4,
  currentIndex,
  contentRef,
  onActiveChange,
  onSelect,
  label = 'Chapters',
  className,
}: ChapterScrubberProps) {
  const prefersReducedMotion = useReducedMotion();
  const scroller = usePageScroller();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const cardRef = React.useRef<HTMLDivElement>(null);
  const buttonsRef = React.useRef<Array<HTMLButtonElement | null>>([]);
  // Namespaced so option ids stay unique across instances and don't depend on
  // chapter.id being a valid, collision-free DOM id.
  const baseId = React.useId();
  const optionId = (index: number) => `${baseId}-opt-${index}`;

  const rawPointer = useMotionValue(0);
  const rawStrength = useMotionValue(0);
  const springPointer = useSpring(rawPointer, POINTER_SPRING);
  const springStrength = useSpring(rawStrength, STRENGTH_SPRING);
  // Reduced motion: drop the temporal easing but keep the spatial wave, so the
  // rise is instant rather than sprung.
  const pointer = prefersReducedMotion ? rawPointer : springPointer;
  const strength = prefersReducedMotion ? rawStrength : springStrength;

  const [activeIndex, setActiveIndex] = React.useState(0);
  const [engaged, setEngaged] = React.useState(false);
  const [flipped, setFlipped] = React.useState(false);
  const [compact, setCompact] = React.useState(false);
  const [cardHeight, setCardHeight] = React.useState(0);
  const hoveringRef = React.useRef(false);
  const focusedRef = React.useRef<number | null>(null);
  const activeRef = React.useRef(0);

  const commitActive = React.useCallback((index: number) => {
    if (index !== activeRef.current) {
      activeRef.current = index;
      setActiveIndex(index);
    }
  }, []);

  const last = chapters.length - 1;

  React.useEffect(() => {
    onActiveChange?.(engaged ? chapters[activeIndex] : null, engaged ? activeIndex : -1);
  }, [engaged, activeIndex, chapters, onActiveChange]);

  // Measure the card so its vertical travel can be clamped to the rail. A layout
  // effect, so a switch between compact and full never paints at the old height.
  React.useLayoutEffect(() => {
    if (cardRef.current) setCardHeight(cardRef.current.offsetHeight);
  }, [activeIndex, compact]);

  // Flip toward the roomier side if the card would spill past the page.
  React.useEffect(() => {
    if (!engaged) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const page = scroller?.getBoundingClientRect();
    const roomLeft = rect.left - (page?.left ?? 0);
    const roomRight = (page?.right ?? window.innerWidth) - rect.right;
    const need = CARD_WIDTH + GAP + 8;
    let useRight = side === 'right';
    if (useRight && roomRight < need && roomLeft >= need) useRight = false;
    if (!useRight && roomLeft < need && roomRight >= need) useRight = true;
    setFlipped(useRight !== (side === 'right'));
  }, [engaged, activeIndex, side, scroller]);

  const resolvedSide = side === 'right' ? (flipped ? 'left' : 'right') : flipped ? 'right' : 'left';

  const totalHeight = chapters.length * rowHeight;
  // Exactly one tick is tabbable at a time (roving tabindex).
  const rovingIndex = engaged ? activeIndex : (currentIndex ?? 0);

  const cardTop = useTransform(pointer, p => {
    const half = cardHeight / 2;
    const center = clamp((p + 0.5) * rowHeight, half, Math.max(half, totalHeight - half));
    return center - half;
  });
  const cardScale = useTransform(strength, [0, 1], [0.97, 1]);
  const cardX = useTransform(strength, [0, 1], [resolvedSide === 'right' ? -6 : 6, 0]);

  // Runs in the event that engages the rail, so the right version is there from the first frame.
  const measureRoom = () => {
    const rail = containerRef.current?.getBoundingClientRect();
    const content = contentRef?.current?.getBoundingClientRect();
    const room = rail && content ? Math.max(content.left - rail.right, rail.left - content.right) : Infinity;
    setCompact(room < CARD_WIDTH + GAP + CONTENT_MARGIN);
  };

  const engageAt = (pointerRow: number, activeAt: number) => {
    rawPointer.set(pointerRow);
    rawStrength.set(1);
    commitActive(clamp(activeAt, 0, last));
    if (!engaged) {
      measureRoom();
      setEngaged(true);
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = listRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const row = (event.clientY - rect.top) / rowHeight - 0.5;
    hoveringRef.current = true;
    engageAt(clamp(row, -0.5, last + 0.5), Math.round(row));
  };

  const handlePointerLeave = () => {
    hoveringRef.current = false;
    if (focusedRef.current != null) {
      rawPointer.set(focusedRef.current);
    } else {
      rawStrength.set(0);
      setEngaged(false);
    }
  };

  // A finger never "leaves" the way a mouse does, so after a touch the rail lets go by itself, once its label has been read.
  const letGoRef = React.useRef(0);
  React.useEffect(() => () => window.clearTimeout(letGoRef.current), []);
  const letGo = () => {
    hoveringRef.current = false;
    focusedRef.current = null;
    buttonsRef.current.find(button => button === document.activeElement)?.blur();
    rawStrength.set(0);
    setEngaged(false);
  };

  // A finger that slid along the rail goes to the chapter it stopped at; one that only tapped does so with its click.
  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') return;
    letGoRef.current = window.setTimeout(letGo, 1200);
    const pressed = buttonsRef.current.indexOf((event.target as Element).closest('button'));
    if (pressed !== activeRef.current) onSelect?.(chapters[activeRef.current], activeRef.current);
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      focusedRef.current = null;
      if (!hoveringRef.current) {
        rawStrength.set(0);
        setEngaged(false);
      }
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    let next = focusedRef.current ?? activeRef.current;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        next = Math.min(last, next + 1);
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        next = Math.max(0, next - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    buttonsRef.current[next]?.focus();
  };

  return (
    <div ref={containerRef} style={{ width: peakLength }} className={cn('relative', className)}>
      <div
        ref={listRef}
        role='listbox'
        aria-label={label}
        aria-orientation='vertical'
        aria-activedescendant={engaged ? optionId(activeIndex) : undefined}
        className='flex w-full touch-none flex-col'
        // A clicked tick keeps focus, and so the rail engaged; measure again on every new hover.
        onPointerEnter={measureRoom}
        onPointerDown={() => window.clearTimeout(letGoRef.current)}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
      >
        {chapters.map((chapter, index) => {
          const isCurrent = index === currentIndex;
          const descText = typeof chapter.description === 'string' ? `. ${chapter.description}` : '';
          return (
            <button
              ref={el => {
                buttonsRef.current[index] = el;
              }}
              key={chapter.id}
              id={optionId(index)}
              type='button'
              role='option'
              aria-selected={isCurrent}
              aria-label={`${chapter.title}${descText}`}
              tabIndex={index === rovingIndex ? 0 : -1}
              onFocus={() => {
                focusedRef.current = index;
                engageAt(index, index);
              }}
              onClick={() => onSelect?.(chapter, index)}
              style={{ height: rowHeight }}
              className={cn(
                'relative flex w-full items-center rounded-sm outline-none',
                // Widens the pointer area by 12px on both sides without moving the tick.
                'before:absolute before:inset-y-0 before:-inset-x-3',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4efe9]',
                resolvedSide === 'left' ? 'justify-end' : 'justify-start'
              )}
            >
              <Tick
                index={index}
                pointer={pointer}
                strength={strength}
                radius={radius}
                restLength={restLength}
                peakLength={peakLength}
                isCurrent={isCurrent}
              />
            </button>
          );
        })}
      </div>

      {chapters[activeIndex] ? (
        <motion.div
          ref={cardRef}
          aria-hidden='true'
          style={{
            top: cardTop,
            x: cardX,
            scale: cardScale,
            opacity: strength,
            ...(resolvedSide === 'right' ? { left: peakLength + GAP } : { right: peakLength + GAP }),
          }}
          className={cn(
            'pointer-events-none absolute z-10 border border-white/10 bg-[#161616]/95 text-[#f4efe9] backdrop-blur-md',
            compact ? 'rounded-lg px-2.5 py-1' : 'w-[260px] rounded-2xl px-4 py-3.5',
            'shadow-[0_2px_6px_-2px_rgba(0,0,0,0.45),0_16px_36px_-12px_rgba(0,0,0,0.65)]',
            resolvedSide === 'right' ? 'origin-left' : 'origin-right'
          )}
        >
          {!compact && chapters[activeIndex].meta ? (
            <div className='mb-1 text-xs font-medium tabular-nums text-[#f4efe9]/50'>{chapters[activeIndex].meta}</div>
          ) : null}
          <div
            className={cn(
              'font-semibold',
              compact ? 'text-xs whitespace-nowrap' : 'truncate text-sm leading-snug tracking-[-0.01em]'
            )}
          >
            {chapters[activeIndex].title}
          </div>
          {!compact && chapters[activeIndex].description ? (
            <p className='mt-1 line-clamp-3 text-sm leading-relaxed text-[#f4efe9]/65'>
              {chapters[activeIndex].description}
            </p>
          ) : null}
        </motion.div>
      ) : null}
    </div>
  );
}

export default ChapterScrubber;
