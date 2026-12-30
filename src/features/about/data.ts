// What the About tiles show. Counts and totals come from the site's own data files.
import { getProjectMedia, projectsArray, type GridMedia } from '@/components/playground/grid-data';
import activities from '@/data/designActivities.json';
import projectData from '@/data/projectData.json';

const details = projectData as Record<string, { subtitle: string; technologies: string[] }>;

/** One colour per project id, taken from its artwork. */
const COLOURS: Record<number, string> = {
  1: '#859466',
  2: '#ad772c',
  3: '#3d77a4',
  4: '#4d4d4d',
  5: '#c78a72',
  6: '#4c4e52',
  7: '#33536b',
  8: '#8e9457',
  9: '#d2cfca',
  10: '#36484d',
  11: '#725425',
  12: '#99870e',
  13: '#5e9ab3',
  14: '#1b416d',
};

export type Project = {
  id: number;
  title: string;
  year: string;
  client: string;
  colour: string;
  media: GridMedia;
};

/** Oldest first. */
export const projects: Project[] = projectsArray
  .map(({ id, header, type }) => ({
    id,
    title: header,
    year: type,
    client: details[id].subtitle.replace(/ \(.*/, ''),
    colour: COLOURS[id],
    media: getProjectMedia(id)!,
  }))
  .sort((a, b) => Number(a.year) - Number(b.year) || a.id - b.id);

export const projectById = (id: number) => projects.find(p => p.id === id)!;

/** The project the page opens on. */
export const FIRST_PROJECT = projectById(12);

/** The words of the opening sentence, and the project each one calls up. */
export const kinds = [
  { word: 'typefaces', id: 2 },
  { word: 'packaging', id: 4 },
  { word: 'books', id: 11 },
  { word: 'brands', id: 14 },
  { word: 'websites', id: 12 },
];

export const links = [
  { label: 'CV', href: 'https://drive.google.com/file/d/1r2jqilfmB_IEjn0m0e2fb13FWa9k1gEh/view?usp=drive_link' },
  { label: 'Portfolio', href: 'https://drive.google.com/file/d/1tW86KZ8NNzjFCEwM_KmDk92ou4kqWE_P/view?usp=drive_link' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/santiago-mejia-mora/' },
  { label: 'GitHub', href: 'https://github.com/SantiMejia99' },
];

/** Facts from the projects' own impact texts in projectData.json. `before` and `after` are out of a hundred. */
export const results = [
  { id: 11, before: 33, after: 46, text: 'of leads became projects, up from 33%' },
  { id: 13, before: 100, after: 24, text: 'less admin work to track guests' },
  { id: 5, before: 0, after: 65, text: 'of the limited edition sold' },
  { id: 14, before: 100, after: 39, text: 'less time formatting documents' },
];

// Tools

/** As `technologies` in projectData.json writes them. */
const TOOL_NAMES = [
  'Illustrator',
  'Photoshop',
  'InDesign',
  'Procreate',
  'Figma',
  'After Effects',
  'FontForge',
  'Blender',
  'AutoCAD',
  'WordsFlow',
  'React',
  'JavaScript',
  'Tailwind',
  'GSAP',
  'Python',
  'GitHub',
  'Vercel',
  'Squarespace',
  'Microsoft Excel',
  'Microsoft Office',
];

export type Tool = { name: string; projects: Project[] };

/** The six used most; tools used equally often keep the order above. */
export const tools: Tool[] = TOOL_NAMES.map(name => {
  const written = new RegExp(`\\b${name}\\b`, 'i');
  return { name, projects: projects.filter(p => details[p.id].technologies.some(line => written.test(line))) };
})
  .sort((a, b) => b.projects.length - a.projects.length)
  .slice(0, 6);

// Design sessions

export type Session = { date: string; hours: number; entry: string };

export const sessions: Session[] = activities
  .map(({ date, weight, entry }) => ({ date, hours: weight, entry }))
  .sort((a, b) => a.date.localeCompare(b.date));

export const hoursIn = (list: Session[]) => list.reduce((sum, s) => sum + s.hours, 0);
export const totalHours = hoursIn(sessions);

// Noon, so that no time zone moves a session to the day before.
const noon = (date: string) => new Date(`${date}T12:00:00`);
const write = (date: Date, options: Intl.DateTimeFormatOptions) => date.toLocaleDateString('en-US', options);

export const longDate = (date: string) => write(noon(date), { month: 'long', day: 'numeric', year: 'numeric' });

export type Group = { label: string; name: string; list: Session[] };

/** Longest first, so in a column the solid squares sit under the striped ones. */
const group = (label: string, name: string, list: Session[]): Group => ({
  label,
  name,
  list: [...list].sort((a, b) => b.hours - a.hours),
});

/** Every month from the first session to the last, also the empty ones. */
function byMonth(): Group[] {
  const months: Group[] = [];
  const last = sessions[sessions.length - 1].date.slice(0, 7);
  for (const d = noon(`${sessions[0].date.slice(0, 7)}-01`); ; d.setMonth(d.getMonth() + 1)) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const list = sessions.filter(s => s.date.startsWith(key));
    months.push(group(write(d, { month: 'short' }), write(d, { month: 'long', year: 'numeric' }), list));
    if (key >= last) return months;
  }
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const weekday = (date: string) => (noon(date).getDay() + 6) % 7;

const LENGTHS = Array.from({ length: Math.max(...sessions.map(s => s.hours)) }, (_, i) => i + 1);

export const views = {
  Month: byMonth(),
  Weekday: WEEKDAYS.map((name, i) =>
    group(
      name.slice(0, 3),
      name,
      sessions.filter(s => weekday(s.date) === i)
    )
  ),
  Length: LENGTHS.map(h =>
    group(
      `${h} h`,
      `${h} hour sessions`,
      sessions.filter(s => s.hours === h)
    )
  ),
};
export type View = keyof typeof views;
