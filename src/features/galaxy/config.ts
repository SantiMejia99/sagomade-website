// Tunables for the home. Look and feel are the owner's call; change them here.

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
  // The screen's edges and scanlines are drawn on the projects only. The background is one flat colour everywhere: any
  // shading on a black this dark turns into visible lines, because a screen has only a few steps between it and black.
  edge: { from: 0.5, dark: 0.8 }, // projects sink into the void from this far out (0 centre, 1 corner), by this much
  scan: { period: 3, opacity: 0.055 }, // px, and how dark each line is

  lean: 0.045, // how far the view leans toward a mouse, radians

  size: {
    // Height of a project in px in the grid: a share of the screen, within limits.
    grid: { ofWidth: 0.182, ofHeight: 0.29, min: 150, max: 380, portraitOfWidth: 0.47 },
    project: { w: 0.98, h: 0.7 }, // share of the screen one project fills
    raise: 0.1, // how far above the middle it floats, leaving room for its text (project heights)
  },

  move: {
    scroll: 1.1, // two-finger scroll and mouse wheel, px of travel per px scrolled (same as the current home)
    follow: 38, // how tightly the grid follows a scroll (higher = tighter, lower = smoother)
    pinch: 0.016, // zoom per trackpad pinch unit
    wheel: 0.22, // zoom per notch of a mouse wheel
    commit: 0.12, // how much of a zoom counts as meaning it; less springs back
    rate: 7, // spring speed when flying somewhere
    settleMs: 150, // quiet time before the view settles
    threshold: 4, // px before a press becomes a drag
    glide: 0.38, // s, how long a drag's momentum carries
  },

  // Pointing at a project: it comes forward and turns toward the pointer, its text types out, the others dim.
  hover: {
    restMs: 90, // how long to rest on one first
    calmMs: 260, // the same beside a small window, which the pointer is often on its way to
    rate: 9, // how fast it responds
    lift: 1.09, // how much bigger it gets
    turn: 0.24, // how far it turns, radians
    others: 0.38, // brightness of the rest
  },

  // The void around a project. Zooming in on one lets go of the others: they drift back, smaller and darker the further
  // away they were, and never quite end.
  // After the boot screen the projects come on one by one, in no order, over this long (s).
  wake: 0.9,

  space: {
    near: 2.3, // how far back its neighbours drift, in project heights
    grow: 2.4, // how many times further each next ring goes
    spread: 0.45, // 0 = they gather behind the project, 1 = they keep their place on screen
    fade: 2, // distance at which one is half as bright
    scatter: 0.3, // how far they stray from their row and column on the way, on screen
    bob: 0.014, // idle floating, project heights
    tilt: 0.075, // idle turning of the project you are at, radians
    follow: 0.13, // how far it turns toward the pointer, radians
  },

  dpr: { desktop: 2, phone: 1.5 },
  // Drawings per second. Drawing costs the most of all it does, so a home that nobody touches is drawn less often than a
  // fast screen can show. In use it is drawn for every frame.
  pace: {
    idle: 60,
    idleAfterMs: 2000, // after the last move, scroll, press or key
    beside: 30, // behind a small window, while the pointer is not on the home
  },
  // Clips playing at once, and how often a clip's picture is refreshed (large / small on screen).
  clips: {
    desktop: 14,
    phone: 5,
    uploadsPerFrame: 4,
    // Browsers where one copy takes longer than costlyMs (Safari) get fewer: how many per frame, and how often a clip
    // in the middle or at the edge of the screen gets a new picture.
    costlyMs: 0.2,
    costly: {
      still: { perFrame: 3, middleMs: 30, edgeMs: 80 },
      moving: { perFrame: 2, middleMs: 45, edgeMs: 130 },
      stallMs: 5, // a copy this slow
      restMs: 60, // is followed by a pause this long
    },
    // By project id: clips with a lighter background baked in, and how much lighter (0 to 1). Paradigm Shift has a grey oval.
    key: { 10: 0.09 } as Record<number, number>,
  },
} as const;
