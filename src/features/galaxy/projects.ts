import { projectsArray } from '@/components/playground/grid-data';

export type GalaxyProject = { id: number; title: string; year: string };

/** Every project in the site's data, in the site's order. Add one there and the grid takes it in by itself. */
export const galaxyProjects: GalaxyProject[] = projectsArray.map(p => ({ id: p.id, title: p.header, year: p.type }));

export const pad2 = (n: number) => String(n).padStart(2, '0');
