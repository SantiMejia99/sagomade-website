import type { ReactNode } from 'react';

type ChapterProps = {
  /** The section's id on the rail at the side of the page. */
  id: string;
  title: string;
  /** Under the title, or across from it where it stands on top: where the longer telling opens. */
  more?: ReactNode;
  /** Next to a title that stands on top: what sets the figure under it. */
  beside?: ReactNode;
  children?: ReactNode;
};

/** A chapter's title, which stays beside its words while they pass. Without words it stands above the figure after it. */
export default function Chapter({ id, title, more, beside, children }: ChapterProps) {
  return (
    // The place to jump to is the chapter: its title moves along with the reader.
    <div className='story-chapter' data-section={id} data-words={children ? true : undefined}>
      <header>
        <h2>{title}</h2>
        {beside}
        {more && <div className='story-more'>{more}</div>}
      </header>
      {children && <div className='story-body'>{children}</div>}
    </div>
  );
}
