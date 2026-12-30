import type { ReactNode } from 'react';

type ChapterProps = {
  /** The section's id on the rail at the side of the page. */
  id: string;
  /** Its name there. */
  name: string;
  title: string;
  children: ReactNode;
};

/** One chapter's words, in the reading column. */
export default function Chapter({ id, name, title, children }: ChapterProps) {
  return (
    <div className='story-text'>
      <p data-section={id} className='story-name'>
        {name}
      </p>
      <h2>{title}</h2>
      {children}
    </div>
  );
}

/** Paragraphs that are stored as HTML in projectData.json. */
export function Points({ points }: { points: string[] }) {
  return points.map(point => <p key={point} dangerouslySetInnerHTML={{ __html: point }} />);
}
