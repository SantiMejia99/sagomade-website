// Tunables for the home prototype. Look and feel are the owner's call; change them here.

export const GALAXY = {
  void: 0x0d0d0d, // equal to the background baked into every clip

  // Space between projects, in project heights. The neurons grow in these gaps.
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
    overview: 0.42, // of the reading size, zoomed all the way out
    overviewPortrait: 0.55,
    project: { w: 0.86, h: 0.64 }, // share of the screen one project fills
  },

  move: {
    scroll: 1.1, // two-finger scroll and mouse wheel, px of travel per px scrolled (same as the current home)
    follow: 24, // how tightly the grid follows a scroll (higher = tighter)
    pinch: 0.011, // levels per trackpad pinch unit
    rate: 7, // spring speed when flying somewhere
    settleMs: 170, // quiet time before the view lines up with a project
    threshold: 4, // px before a press becomes a drag
    glide: 0.38, // s, how long a drag's momentum carries
  },

  hover: { restMs: 90, open: 11, lift: 1.04, related: 0.85, others: 0.32 },

  neurons: {
    line: 0.4, // brightness of the branches
    body: 0.85, // brightness of a category's cell body
    calm: 0.13, // signals per second along each branch
    fired: 0.75, // the same while its category is pointed at
    sway: 0.012, // how much the branches move, in project heights
    deep: { scale: 2.7, z: -2.4, brightness: 0.035 }, // the out-of-focus layer behind the grid
  },

  dpr: { desktop: 2, phone: 1.5 },
  // Clips playing at once, and how often a clip's picture is refreshed (large / small on screen).
  clips: { desktop: 14, phone: 5, uploadsPerFrame: 4, largePx: 170, smallIntervalMs: 62 },
} as const;
