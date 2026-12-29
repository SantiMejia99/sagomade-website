import { projectsArray } from '@/components/playground/grid-data';

export type Category = { id: string; name: string; projects: number[] };

/**
 * DRAFT. The owner has not approved these names or this sorting; it is one guess so the prototype has something to
 * travel through. Add a project id to a category, or a whole new category, and the map grows by itself (layout.ts).
 */
export const DRAFT_CATEGORIES: Category[] = [
  { id: 'brand', name: 'Brand', projects: [14, 13] },
  { id: 'print', name: 'Print and Editorial', projects: [6, 11, 1, 8, 10] },
  { id: 'type', name: 'Type', projects: [2] },
  { id: 'packaging', name: 'Packaging', projects: [3, 4] },
  { id: 'product', name: 'Product and Apparel', projects: [5, 9, 7] },
  { id: 'digital', name: 'Digital', projects: [12] },
];

export type GalaxyProject = { id: number; title: string; year: string; category: number };

const byId = new Map(projectsArray.map(p => [p.id, p]));

// Every project in the site's data, once. One that no category lists yet lands in the last category, so nothing can
// silently go missing from the map.
export const galaxyProjects: GalaxyProject[] = [];
DRAFT_CATEGORIES.forEach((category, c) => {
  for (const id of category.projects) {
    const p = byId.get(id);
    if (!p) continue;
    byId.delete(id);
    galaxyProjects.push({ id, title: p.header, year: p.type, category: c });
  }
});
for (const p of byId.values())
  galaxyProjects.push({ id: p.id, title: p.header, year: p.type, category: DRAFT_CATEGORIES.length - 1 });

export const pad2 = (n: number) => String(n).padStart(2, '0');
