import type { ReactNode, Ref } from 'react';

/**
 * A page's outer margins and widest size. It is also the container that the pages' `@min-[...]` classes measure, so a page
 * lays itself out for the space it is given. Keep `position: fixed` parts outside it: some browsers hold them to a container.
 */
export default function PageFrame({ ref, children }: { ref?: Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <div ref={ref} className='@container'>
      <div className='mx-auto max-w-[1280px] p-8'>{children}</div>
    </div>
  );
}
