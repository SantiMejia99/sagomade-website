import { LINE, SHAPES, TALL } from './Glyph';

/**
 * What the dashboard shows is measured from the font itself. `ALIKE` is how much of a letter has the same shape as Arial's:
 * both set to one height and laid over each other, the part they share out of all they cover together, in percent.
 */
const ALIKE: Record<string, number> = {
  A: 35,
  B: 17,
  C: 12.5,
  D: 12.9,
  E: 25.3,
  F: 26.6,
  G: 31.3,
  H: 26.3,
  I: 24.5,
  J: 12.9,
  K: 31.6,
  L: 28.4,
  M: 36.2,
  N: 28.7,
  O: 31.9,
  P: 32.9,
  Q: 34.6,
  R: 36.6,
  S: 13.6,
  T: 26.4,
  U: 26.3,
  V: 31.3,
  W: 31.1,
  X: 34.4,
  Y: 26.1,
  Z: 33.4,
};
/** The type size at which Arial's capitals are as tall as these letters. */
export const ARIAL_SIZE = 1381;

export const LETTERS = Object.keys(ALIKE).map(char => ({
  char,
  lines: SHAPES[char].stripes.length,
  own: Math.round(100 - ALIKE[char]),
}));
export const LINES = LETTERS.reduce((sum, { lines }) => sum + lines, 0);
export const MOST = Math.max(...LETTERS.map(({ lines }) => lines));
export const OWN = Math.round(100 - Object.values(ALIKE).reduce((sum, n) => sum + n, 0) / LETTERS.length);

/** How thick the finest line is, in mm, on a letter of so many cm. */
export const finest = (cm: number) => (cm * 10 * LINE) / TALL;
