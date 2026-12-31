import type { ReactNode } from 'react';

type ChapterProps = {
  /** The section's id on the rail at the side of the page. */
  id: string;
  title: string;
  children?: ReactNode;
};

/** A chapter's title, which stays beside its words while they pass. Without words it stands above the figure after it. */
export default function Chapter({ id, title, children }: ChapterProps) {
  return (
    <div className='story-chapter' data-words={children ? true : undefined}>
      <h2 data-section={id}>{title}</h2>
      {children && <div className='story-body'>{children}</div>}
    </div>
  );
}

const POINT = /^<strong>(.*?):?<\/strong>:?\s*(.*)$/s;

/** Points that are stored as `<strong>Name:</strong> text` in projectData.json. */
export function Points({ points }: { points: string[] }) {
  return (
    <ul className='story-points'>
      {points.map(point => {
        const [, name, text] = POINT.exec(point) ?? [null, '', point];
        return (
          <li key={point}>
            {name && <h3>{name}</h3>}
            <p dangerouslySetInnerHTML={{ __html: text }} />
          </li>
        );
      })}
    </ul>
  );
}
