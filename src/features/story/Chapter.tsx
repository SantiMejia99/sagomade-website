import type { ReactNode } from 'react';

type ChapterProps = {
  /** The section's id on the rail at the side of the page. */
  id: string;
  title: string;
  /** `side` keeps the title beside the words while they pass; `columns` sets them under it, side by side. */
  layout?: 'side' | 'columns';
  children?: ReactNode;
};

/** A chapter's title and words. They start and end where the figures do. */
export default function Chapter({ id, title, layout = 'side', children }: ChapterProps) {
  return (
    <div className='story-chapter' data-layout={children ? layout : undefined}>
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
