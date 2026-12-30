import type { CSSProperties } from 'react';

type SquareProps = {
  /** Solid without either. */
  striped?: boolean;
  empty?: boolean;
  dimmed?: boolean;
  style?: CSSProperties;
};

/** The one mark every chart is made of. */
export default function Square({ striped, empty, dimmed, style }: SquareProps) {
  return (
    <i
      className='about-square'
      data-striped={striped || undefined}
      data-empty={empty || undefined}
      data-dimmed={dimmed || undefined}
      style={style}
    />
  );
}

type DotsProps = { cell: number; columns: number; rows: number; left?: number; bottom?: number };

/** The grid behind a chart: a dot wherever a square could be. */
export function Dots({ cell, columns, rows, left = 0, bottom = 0 }: DotsProps) {
  return (
    <div
      className='about-dots'
      style={{ left, bottom, width: columns * cell, height: rows * cell, backgroundSize: `${cell}px ${cell}px` }}
    />
  );
}
