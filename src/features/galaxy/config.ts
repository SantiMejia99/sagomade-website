// Tunables for the home prototype. Look and feel are the owner's call; change them here.

export const GALAXY = {
  void: 0x0d0d0d, // equal to the background baked into every clip

  // Space between projects, in project heights.
  gap: { x: 0.26, y: 0.32 },

  lens: {
    // Angle from the middle of the screen to its corner, in degrees. Bigger = a stronger fish-eye.
    cornerAngle: 52,
    // Projection curve, 0 to 1: 0 is an even fish-eye, 1 squeezes the edges the hardest.
    bulge: 0.5,
    fringe: 0.003, // colour fringing toward the edges of the glass (fraction of a clip)
  },
  lean: 0.045, // how far the view leans toward a mouse, radians

  size: {
    // Height of a project in px at the reading distance: a share of the screen, within limits.
    reading: { ofWidth: 0.167, ofHeight: 0.27, min: 150, max: 340, portraitOfWidth: 0.44 },
    overview: 0.5, // of the reading size, zoomed all the way out
    overviewPortrait: 0.55,
    project: { w: 0.98, h: 0.7 }, // share of the screen one project fills
    raise: 0.1, // how far above the middle it floats, leaving room for its text (project heights)
  },

  move: {
    scroll: 1.1, // two-finger scroll and mouse wheel, px of travel per px scrolled (same as the current home)
    follow: 24, // how tightly the grid follows a scroll (higher = tighter)
    pinch: 0.016, // levels per trackpad pinch unit
    wheel: 0.22, // levels per notch of a mouse wheel
    commit: 0.12, // how much of a zoom counts as meaning it; less springs back
    rate: 7, // spring speed when flying somewhere
    settleMs: 150, // quiet time before the view settles
    threshold: 4, // px before a press becomes a drag
    glide: 0.38, // s, how long a drag's momentum carries
  },

  hover: { restMs: 90, open: 11, lift: 1.05, related: 0.85, others: 0.45 },

  // The void around a project. Zooming in on one lets go of the others: they drift back, smaller and darker the further
  // away they were, and never quite end.
  space: {
    near: 2.3, // how far back its neighbours drift, in project heights
    grow: 2.4, // how many times further each next ring goes
    spread: 0.45, // 0 = they gather behind the project, 1 = they keep their place on screen
    fade: 2, // distance at which one is half as bright
    scatter: 0.3, // how far they stray from their row and column on the way, on screen
    recess: 0.7, // inside a category, how far the other categories stand back
    bob: 0.014, // idle floating, project heights
    tilt: 0.075, // idle turning of the project you are at, radians
    follow: 0.13, // how far it turns toward the pointer, radians
  },

  // Size of category names: large when zoomed out, stepping back once inside.
  names: { inside: 0.62 },

  dpr: { desktop: 2, phone: 1.5 },
  // Clips playing at once, and how often a clip's picture is refreshed (large / small on screen).
  clips: {
    desktop: 14,
    phone: 5,
    uploadsPerFrame: 4,
    largePx: 170,
    smallIntervalMs: 62,
    // By project id: clips with a lighter background baked in, and how much lighter (0 to 1). Paradigm Shift has a grey oval.
    key: { 10: 0.09 } as Record<number, number>,
  },
} as const;
