// Tunables for the galaxy prototype. Look and feel are the owner's call; change them here.

export const GALAXY = {
  void: 0x0d0d0d, // equal to the background baked into every clip

  lens: {
    // Angle from the middle of the screen to its corner, in degrees. Bigger = a stronger fish-eye.
    cornerAngle: 68,
    // Projection curve, 0 to 1: 0 is an even fish-eye, 1 squeezes the edges the hardest.
    bulge: 0.5,
    fringe: 0.0035, // colour fringing toward the edges of the glass (fraction of a clip)
  },

  // Camera tilt (radians) at each level: all categories, one category, one project.
  pitch: [0.56, 0.2, 0],
  lean: 0.05, // how far the view leans toward a mouse, radians

  // Share of the screen each level fills.
  fit: {
    galaxy: { w: 0.94, h: 0.9 },
    galaxyPortrait: { w: 0.94, h: 0.74 },
    category: { w: 0.84, h: 0.68 },
    project: { w: 0.86, h: 0.64 },
    minDisc: 240, // px: projects never get smaller than this at category level (150 on phones); drag to see the rest
    minDiscPhone: 150,
  },

  travel: {
    // Scrolling down (or swiping up on a trackpad) goes in, like moving down a page. Pinching always works naturally.
    scrollDownGoesIn: true,
    wheel: 0.0026, // levels per wheel pixel
    pinch: 0.012, // levels per trackpad pinch unit
    settleMs: 130, // quiet time after which a part-way scroll finishes its step
    commit: 0.1, // share of a level that counts as meaning it
    rate: 6.5, // spring speed of travel (higher = faster)
  },

  drag: {
    threshold: 4, // px before a press becomes a drag
    glide: 0.38, // s, how long momentum carries
    rubber: 0.35, // resistance past the edge of the map
  },

  hover: { restMs: 90, open: 11, lift: 1.05, others: 0.42 },

  // Where the middle of the map sits on the overview, in map half-heights (the near half bulges, so look past it).
  overviewY: -0.06,
  overviewScale: 1.22, // projects are drawn a little larger than life on the overview

  float: { amp: 0.014, minPeriod: 8, maxPeriod: 12 }, // slow drift, in project heights

  dust: { desktop: 20000, phone: 7000 },
  dpr: { desktop: 2, phone: 1.5 },
  // Clips playing at once, and how often a clip's picture is refreshed (large / small on screen).
  clips: { desktop: 14, phone: 5, uploadsPerFrame: 4, largePx: 170, smallIntervalMs: 62 },
} as const;
