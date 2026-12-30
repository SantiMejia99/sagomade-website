import projectData from '@/data/projectData.json';
import { getProjectMedia, projectsArray } from '@/components/playground/grid-data';

// Everything search can open. Projects reuse the grid's short titles and posters; the long title, client, category and
// tools can be searched too.

export type Page = {
  path: string;
  title: string;
  meta: string;
  /** The grid's artwork, cut out of its background (see make-thumbs.mjs). */
  thumb?: string;
  keywords: string;
};

const details = projectData as Record<
  string,
  { title: string; subtitle: string; year: string; category: string; technologies: string[] }
>;

const thumbs = import.meta.glob<string>('./thumbs/*.webp', { eager: true, import: 'default' });
const thumbFor = (poster?: string) =>
  poster && thumbs[poster.replace('/videos/grid/', './thumbs/').replace('-poster', '')];

export const PAGES: Page[] = [
  { path: '/', title: 'Home', meta: 'Page', keywords: 'home grid projects work' },
  {
    path: '/about',
    title: 'About',
    meta: 'Page',
    keywords:
      'about cv resume portfolio linkedin github tools colours typeface results design uptime toronto products games code match point finance app sago-kit',
  },
  { path: '/contact', title: 'Contact', meta: 'Page', keywords: 'contact email get in touch hire location' },
];

export const PROJECTS: Page[] = projectsArray.map(({ id, header }) => {
  const d = details[id];
  return {
    path: `/projects/${id}`,
    title: header,
    meta: d ? `${d.year} · ${d.category}` : 'Project',
    thumb: thumbFor(getProjectMedia(id)?.poster),
    keywords: d ? [d.title, d.subtitle, d.category, d.year, ...d.technologies].join(' ') : '',
  };
});

const normalise = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const INDEX = [...PAGES, ...PROJECTS].map(page => ({
  page,
  title: normalise(page.title),
  rest: normalise(page.keywords),
}));

/** Every typed word must match. Title matches rank above matches in the details. */
export function searchPages(query: string): Page[] {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  return INDEX.map(({ page, title, rest }) => {
    let score = 0;
    for (const word of words) {
      if (title.startsWith(word)) score += 4;
      else if (title.includes(` ${word}`)) score += 3;
      else if (title.includes(word)) score += 2;
      else if (rest.includes(word)) score += 1;
      else return { page, score: 0 };
    }
    return { page, score };
  })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(r => r.page);
}
