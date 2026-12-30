import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { NOT_FOUND_TITLE, PAGES, SITE_NAME, SITE_URL, type PageMeta } from '../src/lib/page-meta';

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function headTags({ path, title, description, image }: PageMeta): string {
  const url = SITE_URL + path;
  const meta = (key: 'name' | 'property', name: string, content: string) =>
    `<meta ${key}="${name}" content="${escapeHtml(content)}" />`;
  return [
    `<title>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    `<link rel="canonical" href="${url}" />`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', SITE_URL + image),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', SITE_URL + image),
  ].join('\n    ');
}

/**
 * After a build, writes the HTML of every page in PAGES (link previews and many crawlers do not run scripts), 404.html,
 * robots.txt and sitemap.xml. Vercel serves these files as they are: see vercel.json.
 */
export function pageFiles(): Plugin {
  let publicDir = '';
  return {
    name: 'page-files',
    apply: 'build',
    enforce: 'post', // after Vite has written index.html into the bundle
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset') this.error('index.html is not in the build');
      const template = String(index.source);
      const parts = template.split(/<title>.*?<\/title>/);
      if (parts.length !== 2) this.error('index.html must have exactly one <title>');
      const withHead = (tags: string) => parts.join(tags);
      const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source });

      for (const page of PAGES) {
        if (!existsSync(path.join(publicDir, page.image))) {
          this.error(`${page.path} has no share picture (public${page.image}). Run scripts/share_images.py.`);
        }
        const html = withHead(headTags(page));
        if (page.path === '/') index.source = html;
        else emit(`${page.path.slice(1)}/index.html`, html);
      }
      emit(
        '404.html',
        withHead(`<title>${escapeHtml(NOT_FOUND_TITLE)}</title>\n    <meta name="robots" content="noindex" />`)
      );
      emit('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
      const urls = PAGES.map(page => `  <url><loc>${SITE_URL}${page.path}</loc></url>`).join('\n');
      emit(
        'sitemap.xml',
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      );
    },
  };
}
