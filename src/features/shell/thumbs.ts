import { getProjectMedia } from '@/components/playground/grid-data';
import { projectIdOf } from './pages-state';

// The grid's artwork, cut out of its background (see make-thumbs.mjs). Always files of their own: the dock is part of the
// first load, and needs only the pictures of the pages that are open.
const thumbs = import.meta.glob<string>('./thumbs/*.webp', { eager: true, import: 'default', query: '?no-inline' });

export function thumbFor(path: string) {
  const poster = getProjectMedia(Number(projectIdOf(path)))?.poster;
  return poster && thumbs[poster.replace('/videos/grid/', './thumbs/').replace('-poster', '')];
}
