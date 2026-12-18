/**
 * Desk intro source. To swap in the real photo, change `photo` and the four
 * `screen` corners. Everything else has a working default.
 *
 * Corners are fractions of the image: x / image width, y / image height,
 * measured from the top-left. They mark the lit picture area of the monitor,
 * inside the bezel, in the order top-left, top-right, bottom-right,
 * bottom-left. /lab/calibrate lets you drag them on the photo and prints
 * this block. See docs/retro-redesign.md.
 */

export type Point = readonly [x: number, y: number];
/** Top-left, top-right, bottom-right, bottom-left. */
export type Quad = readonly [Point, Point, Point, Point];

export interface DeskConfig {
  /** Photo URL under public/. Keep it at or under about 2000px wide. */
  photo: string;
  /** Monitor picture area, as fractions of the photo. */
  screen: Quad;
  /**
   * Greyscale depth map for the same framing, white = near. Optional: without
   * it the scene is a flat plane and the dolly still works, minus parallax.
   */
  depth?: string;
  /** How far the nearest depth sits in front of the monitor, in photo heights. */
  depthScale?: number;
  /** Real width / height of the monitor picture. Estimated from the corners when omitted. */
  screenAspect?: number;
  /** Alt text is not needed (the photo is decorative), but the credit is shown in the lab index. */
  label: string;
}

export const deskConfig: DeskConfig = {
  // PLACEHOLDER. Drawn by docs/retro-redesign/tools/make-placeholder.cjs.
  photo: '/intro/desk-placeholder.jpg',
  depth: '/intro/desk-placeholder-depth.jpg',
  screen: [
    [0.334, 0.1965],
    [0.67, 0.2026],
    [0.668, 0.4891],
    [0.336, 0.4951],
  ],
  depthScale: 0.3,
  screenAspect: 16 / 9,
  label: 'Placeholder desk',
};
