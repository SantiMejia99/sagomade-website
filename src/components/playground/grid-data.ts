import projects from '@/app/dashboard/data.json';

export type Project = {
  id: number;
  header: string;
  type: string;
};

export const projectsArray = Object.values(projects);

export type GridMedia = { kind: 'video'; webm: string; mp4: string; poster: string };

// 30 fps looping clips for every project (see public/videos/grid). 11-14 are rendered from code in
// tools/grid-animations.
const video = (name: string): GridMedia => ({
  kind: 'video',
  webm: `/videos/grid/${name}.webm`,
  mp4: `/videos/grid/${name}.mp4`,
  poster: `/videos/grid/${name}-poster.webp`,
});

const mediaMap: Record<number, GridMedia> = {
  1: video('consultation-notice'),
  2: video('espacio-ideal'),
  3: video('wine-bottles'),
  4: video('beer-bottles'),
  5: video('standing-desk'),
  6: video('poss-magazine'),
  7: video('running-shirt'),
  8: video('green-standards-toolkit'),
  9: video('tote-bag'),
  10: video('paradigm-shift'),
  11: video('espacio-catalogues'),
  12: video('espacio-website'),
  13: video('biglieri-25-years'),
  14: video('biglieri-cube'),
};

export const colorMap: Record<number, string> = {
  1: '#0d0d0d',
  2: '#0d0d0d',
  3: '#0d0d0d',
  4: '#0d0d0d',
  5: '#0d0d0d',
  6: '#0d0d0d',
  7: '#0d0d0d',
  8: '#0d0d0d',
  9: '#0d0d0d',
  10: '#0d0d0d',
  11: '#0d0d0d',
  12: '#0d0d0d',
  13: '#0d0d0d',
  14: '#0d0d0d',
};

// Returns the same object for a given id every time, so it is safe to pass to memoized components.
export function getProjectMedia(id: number): GridMedia | undefined {
  return mediaMap[id];
}
