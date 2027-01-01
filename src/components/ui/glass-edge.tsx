import './glass-edge.css';
import { useEffect, useRef } from 'react';
import { usePageScroller } from '@/lib/page-scroller';

/**
 * How the glass bends the page, down its height: green is how far up it looks, half is straight through. Flat at first,
 * then ever steeper, so that the page curls back at the rim as in a thick, rounded edge.
 */
const CURVE = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12;
  const green = Math.round(128 * (1 - t ** 2.4));
  return `<stop offset='${(0.3 + 0.7 * t).toFixed(3)}' stop-color='rgb(128,${green},128)'/>`;
}).join('');
const MAP = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='96' preserveAspectRatio='none'><linearGradient id='g' x2='0' y2='1'>${CURVE}</linearGradient><rect width='64' height='96' fill='url(#g)'/></svg>`
)}`;
/** The map is the same all the way across, so it is laid wider than any screen. Height as in the styles. */
const WIDEST = 8000;
const HEIGHT = 96;
const BEND = 84;
const BEND_MORE = 70;
/** The scrolling, in px per ms, at which the glass does all it can; and how quickly it gets there and calms down, in ms. */
const FAST = 3.2;
const RISE = 90;
const CALM = 420;
/** Over the last stretch of a page the glass goes, so that what stands there is clear. */
const END = 180;

/** The glass edge at the foot of a page. It bends more while the page moves, and its light follows the pointer. */
export function GlassEdge() {
  const edge = useRef<HTMLDivElement>(null);
  const bend = useRef<SVGFEDisplacementMapElement>(null);
  const scroller = usePageScroller();

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = scroller ?? document.documentElement;
    const { style } = edge.current!;
    let frame = 0;
    let before = 0;
    let last = root.scrollTop;
    let speed = 0;
    let light = 0.5;
    let goal = 0.5;

    const end = () => {
      const left = root.scrollHeight - root.clientHeight - root.scrollTop;
      style.opacity = String(Math.min(1, Math.max(0, left / END)));
    };
    const step = (now: number) => {
      const ms = Math.min(50, Math.max(1, now - before));
      before = now;
      const top = root.scrollTop;
      const wanted = still ? 0 : Math.min(1, Math.abs(top - last) / ms / FAST);
      last = top;
      speed += (wanted - speed) * (1 - Math.exp(-ms / (wanted > speed ? RISE : CALM)));
      light += (goal - light) * (1 - Math.exp(-ms / 140));
      const calm = speed < 0.004 && Math.abs(goal - light) < 0.001;
      if (calm) speed = 0;
      style.setProperty('--speed', speed.toFixed(3));
      style.setProperty('--light', `${(light * 100).toFixed(2)}%`);
      bend.current!.setAttribute('scale', (BEND + BEND_MORE * speed).toFixed(1));
      end();
      frame = calm ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(step);
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const box = edge.current!.getBoundingClientRect();
      goal = (e.clientX - box.left) / (box.width || 1);
      wake();
    };

    const target = scroller ?? window;
    target.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    const observer = new ResizeObserver(end);
    observer.observe(scroller?.firstElementChild ?? document.body);
    end();
    return () => {
      target.removeEventListener('scroll', wake);
      window.removeEventListener('pointermove', onPointer);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [scroller]);

  return (
    <div ref={edge} className='glass-edge' aria-hidden='true'>
      <svg width='0' height='0' style={{ position: 'absolute' }}>
        <filter id='glass-lens' x='0' y='0' width='100%' height='100%' colorInterpolationFilters='sRGB'>
          <feImage href={MAP} x='0' y='0' width={WIDEST} height={HEIGHT} preserveAspectRatio='none' result='map' />
          <feDisplacementMap
            ref={bend}
            in='SourceGraphic'
            in2='map'
            scale={BEND}
            xChannelSelector='R'
            yChannelSelector='G'
          />
        </filter>
      </svg>
      <div className='ge-blur' />
      <div className='ge-blur' />
      <div className='ge-blur' />
      <div className='ge-lens' />
      <div className='ge-light' />
    </div>
  );
}
