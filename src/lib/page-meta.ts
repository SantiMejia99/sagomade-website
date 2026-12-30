import projectData from '../data/projectData.json'; // relative: vite.config.ts reads this file too, without the @ alias

/**
 * The facts about every address on the site: what the tab, search results and link previews show.
 * The build writes one HTML file per page from this list (scripts/page_files.ts), plus the sitemap.
 */
export type PageMeta = {
  path: string;
  title: string;
  description: string;
  /** 1200 x 630 JPG in public/, made by scripts/share_images.py. */
  image: string;
};

export const SITE_NAME = 'Sago Made';
export const SITE_URL = 'https://www.sagomade.com';
export const NOT_FOUND_TITLE = `404 | ${SITE_NAME}`;

const SITE_IMAGE = '/share/site.jpg';
const MAX_DESCRIPTION = 160;

/** Whole sentences from the start of a text, up to the limit. The first one stays whole even when it is longer. */
function firstSentences(text: string): string {
  const [first, ...rest] = text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?]) (?=\p{Lu})/u);
  let result = first;
  for (const sentence of rest) {
    if (result.length + 1 + sentence.length > MAX_DESCRIPTION) break;
    result += ` ${sentence}`;
  }
  return result;
}

export const PAGES: PageMeta[] = [
  {
    path: '/',
    title: `${SITE_NAME} | Santiago Mejia, designer in Toronto`,
    description:
      'The design portfolio of Santiago Mejia: typefaces, packaging, catalogues, posters, branding and websites.',
    image: SITE_IMAGE,
  },
  {
    path: '/about',
    title: `About | ${SITE_NAME}`,
    description: 'Santiago Mejia, designer in Toronto. I make typefaces, packaging, books, brands and websites.',
    image: SITE_IMAGE,
  },
  {
    path: '/contact',
    title: `Contact | ${SITE_NAME}`,
    description: 'Get in touch with Sago Made by email, LinkedIn or GitHub. Toronto, CA. Available for new projects.',
    image: SITE_IMAGE,
  },
  ...Object.entries(projectData).map(([id, project]) => ({
    path: `/projects/${id}`,
    title: project.title,
    description: firstSentences(project.overview),
    image: `/share/project-${id}.jpg`,
  })),
];

export function pageTitle(pathname: string): string {
  const path = pathname.replace(/(?<=.)\/+$/, '').toLowerCase(); // the router ignores case and a trailing slash
  return PAGES.find(page => page.path === path)?.title ?? NOT_FOUND_TITLE;
}
