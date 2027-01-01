import { projectsArray } from '@/components/playground/grid-data';
import { projectIdOf } from './pages-state';

/** What the dock and a window's title bar call a page. */
export const nameOf = (path: string) => {
  const id = projectIdOf(path);
  if (id) return projectsArray.find(p => String(p.id) === id)?.header ?? 'page';
  return { '/about': 'About', '/contact': 'Contact' }[path] ?? 'page';
};
