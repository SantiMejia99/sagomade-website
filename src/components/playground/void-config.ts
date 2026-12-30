// Settings of the home's terminal texts and hover light, shared by the pieces that draw them.

export const VOID = {
  // The project under the pointer brightens by this much.
  hover: { liftBrightness: 1.08 },

  // The terminal readout on the active project.
  readout: {
    typeMs: 300, // whole readout types out in this long
    scrambleSteps: 2, // random glyphs a character shows before resolving
    glyphStepMs: 25, // how long each random glyph shows
    glyphs: '░▒▓/\\|_-=+*#<>01',
    cursorBlinkMs: 1000,
    bright: '#f4efe9', // Sago paper-50: title, command, values
    dim: '#969695', // Sago paper-500: prompt, labels, dot leaders, [CLICK]
  },
} as const;

// Deterministic hash of integers to [0, 1). Used for per-cell randomness that must stay the same whenever a cell
// remounts while panning.
export function hash01(...values: number[]): number {
  let h = 0x811c9dc5;
  for (const v of values) {
    h = Math.imul(h ^ (v | 0), 0x01000193);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
  }
  h = Math.imul(h ^ (h >>> 16), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
