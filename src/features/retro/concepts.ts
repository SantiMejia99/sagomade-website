export type ConceptId = 'a' | 'b' | 'c';

export interface Concept {
  id: ConceptId;
  name: string;
  tagline: string;
  description: string;
  specs: [label: string, value: string][];
  /** Sago theme for the chrome around the tube. */
  theme: 'light' | 'dark';
}

export const concepts: Concept[] = [
  {
    id: 'a',
    name: 'Swiss broadcast',
    tagline: 'Edge to edge, lightest CRT',
    description:
      'The site fills the whole window. A thin on-screen display sits on a 12-column grid at the foot of the picture, with registration marks at the corners. The tube is felt more than seen.',
    specs: [
      ['Type', 'Geist, Geist Mono for numbers'],
      ['CRT', '3px scanlines at 9%, vignette, edge fringe'],
      ['Bezel', 'None'],
      ['Palette', 'Light theme, blue status dot'],
    ],
    theme: 'light',
  },
  {
    id: 'b',
    name: 'Phosphor terminal',
    tagline: 'Monochrome tube, heavy glow',
    description:
      'A slim black bezel, a rounded tube and a status line under it. The picture is tinted to one phosphor colour, green or amber, with heavier scanlines, glow and a slow hum bar.',
    specs: [
      ['Type', 'Geist Mono throughout the chrome'],
      ['CRT', '3px lines at 24%, phosphor tint, hum bar'],
      ['Bezel', '10px, 48px status line'],
      ['Palette', 'Dark theme, green-400 or amber-300'],
    ],
    theme: 'dark',
  },
  {
    id: 'c',
    name: 'Living room TV',
    tagline: 'Warm picture in a real cabinet',
    description:
      'A paper-coloured cabinet with a rounded tube, a speaker grille and a control strip. The picture is warmer, with an aperture mask, grain and a burst of static at power on.',
    specs: [
      ['Type', 'Geist, mono labels'],
      ['CRT', '4px lines, RGB mask, grain, warm tint'],
      ['Bezel', '28px cabinet, 104px control strip'],
      ['Palette', 'Light theme card, coral power light'],
    ],
    theme: 'light',
  },
];

export const getConcept = (id: string | undefined) => concepts.find(c => c.id === id);
