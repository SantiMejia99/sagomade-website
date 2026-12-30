// Size and timing of the logo and dock.

export const PHONE_MAX = 767;

export const BAR = {
  height: 40, // every button
  y: 8, // space above and below the buttons, in use and at rest. Beside them too, on a desktop
  restY: 6,
  restScale: 7 / 8, // 13px text: readable, and close enough to full size that growing stays a small movement
  desktop: { edge: 8, restEdge: 6 }, // space left and right of the logo and dock, the same on both sides
  phone: { edge: 4, restEdge: 4 },
  step: 48, // a picture in the dock and the space after it, as in shell.css
  apart: 112, // always left free between the logo and the dock: what the outline needs to reach the top there
};

/** The logo's drawing, as in logo.css. At rest it shrinks further than its button, until it looks as tall as the search icon. */
export const MARK = {
  width: 78,
  height: 20,
  rest: 14, // px high. The icon's box is 16px, its magnifying glass 13px
};

export const IDLE = {
  first: 4500, // ms awake after the site opens, so the bar is seen before it settles
  key: 3000, // after a key press or opening a page
  leave: 1100, // after the pointer moves away
  nearIdle: 56, // px from the small logo or dock that counts as "near"
  nearAwake: 44, // px from the large ones that still counts as near
};
