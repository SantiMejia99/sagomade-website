import type { ReactNode } from 'react';

type TileProps = {
  /** Also the tile's class, `about-<area>`, and its place in the grid (about.css). */
  area: string;
  title?: string;
  note?: ReactNode;
  children?: ReactNode;
};

export default function Tile({ area, title, note, children }: TileProps) {
  return (
    <section className={`about-tile about-${area}`}>
      {title && <h2>{title}</h2>}
      {note !== undefined && <p className='about-note'>{note}</p>}
      {children}
    </section>
  );
}
