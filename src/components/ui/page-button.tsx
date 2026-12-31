import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { pixelFace } from './pixel-face';
import './page-button.css';

interface PageButtonProps {
  /** For a choice in a row: whether it is the one in use. */
  chosen?: boolean;
  /** Icon only; `label` then says what it does. */
  icon?: boolean;
  label?: string;
  /** Makes it a link that opens in a new tab. */
  href?: string;
  expanded?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

/** The one button of the pages: a thin outline in which pixels build the button, which then follows the pointer (pixel-face.ts). */
export function PageButton({ chosen, icon, label, href, expanded, onClick, children }: PageButtonProps) {
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [clicks, setClicks] = useState(0);
  const on = (over || focused) && !chosen;

  const canvas = useRef<HTMLCanvasElement>(null);
  const face = useRef<HTMLSpanElement>(null);
  const pixels = useRef<ReturnType<typeof pixelFace>>(null);
  useEffect(() => {
    const p = (pixels.current = pixelFace(canvas.current!, face.current!));
    return () => p.stop();
  }, []);
  useEffect(() => {
    pixels.current!.set({ filled: on || !!chosen, lifted: on && !pressed });
  }, [on, chosen, pressed]);

  const point = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const part = (v: number, size: number) => Math.min(1, Math.max(0, v / size));
    pixels.current!.point({ x: part(e.clientX - r.left, r.width), y: part(e.clientY - r.top, r.height) });
  };

  const props = {
    className: 'pb',
    'data-icon': icon || undefined,
    'data-on': on || undefined,
    'aria-label': label,
    style: { '--pb-clicks': clicks } as CSSProperties,
    onClick: () => {
      setClicks(n => n + 1);
      onClick?.();
    },
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      point(e);
      setOver(true);
    },
    onPointerMove: point,
    onPointerDown: () => setPressed(true),
    onPointerUp: () => setPressed(false),
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      point(e);
      setOver(false);
      setPressed(false);
    },
    onPointerCancel: () => {
      setOver(false);
      setPressed(false);
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.matches(':focus-visible')) return;
      if (!over) pixels.current!.point(null);
      setFocused(true);
    },
    onBlur: () => setFocused(false),
  };

  const content = (
    <span className='pb-face' ref={face}>
      <canvas ref={canvas} className='pb-pixels' width={0} height={0} aria-hidden />
      <span className='pb-label'>{children}</span>
    </span>
  );

  if (href)
    return (
      <a {...props} href={href} target='_blank' rel='noopener noreferrer'>
        {content}
      </a>
    );
  return (
    <button {...props} type='button' aria-pressed={chosen} aria-expanded={expanded}>
      {content}
    </button>
  );
}
