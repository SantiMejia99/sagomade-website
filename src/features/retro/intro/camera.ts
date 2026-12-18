/**
 * Camera maths for the desk intro. No three.js here: the CSS fallback and the
 * WebGL scene both read the same pose, so the site layer lands on the monitor
 * whichever one is drawing the photo.
 *
 * World space: the photo is a plane at z = 0, one unit tall and `aspect`
 * units wide, centred on the origin, y pointing down (image rows). The camera
 * looks straight down -z and only translates, so a point on the plane
 * projects with a plain scale and offset.
 */
import type { Point, Quad } from './desk.config';

export type Vec2 = [number, number];
export type Quad2 = [Vec2, Vec2, Vec2, Vec2];
/** Row-major 3x3 projective matrix. */
export type Mat3 = [number, number, number, number, number, number, number, number, number];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Pose {
  x: number;
  y: number;
  z: number;
}

export interface IntroPlan {
  /** Focal length in CSS pixels. Scale at the photo plane is `focal / pose.z`. */
  focal: number;
  /** Vertical field of view in degrees, for the WebGL camera. */
  fov: number;
  aspect: number;
  start: Pose;
  end: Pose;
  /** Whole monitor picture in world space. */
  screenQuad: Quad2;
  /** The part of the monitor the site occupies: the tube's aspect, contained in the picture. */
  siteQuad: Quad2;
  viewport: { w: number; h: number };
  tube: Rect;
}

export const INTRO_FOV = 40;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
const dist = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Projective map from the unit square (0,0)(1,0)(1,1)(0,1) onto a quad. */
export function squareToQuad(q: Quad2): Mat3 {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  if ((Math.abs(sx) < 1e-9 && Math.abs(sy) < 1e-9) || Math.abs(det) < 1e-12) {
    return [x1 - x0, x2 - x1, x0, y1 - y0, y2 - y1, y0, 0, 0, 1];
  }
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}

export function applyMat3(m: Mat3, u: number, v: number): Vec2 {
  const w = m[6] * u + m[7] * v + m[8];
  return [(m[0] * u + m[1] * v + m[2]) / w, (m[3] * u + m[4] * v + m[5]) / w];
}

/**
 * CSS `matrix3d()` that maps a `w` by `h` box (transform-origin 0 0) onto a
 * quad. The quad is in the box's own offset-parent coordinates, relative to
 * the box's untransformed top-left.
 */
export function rectToQuadMatrix3d(w: number, h: number, quad: Quad2): string {
  const m = squareToQuad(quad);
  const a = m[0] / w;
  const b = m[1] / h;
  const c = m[2];
  const d = m[3] / w;
  const e = m[4] / h;
  const f = m[5];
  const g = m[6] / w;
  const hh = m[7] / h;
  return `matrix3d(${a},${d},0,${g},${b},${e},0,${hh},0,0,1,0,${c},${f},0,${m[8]})`;
}

/** Image fraction to world space. */
export function toWorld(p: Point, aspect: number): Vec2 {
  return [(p[0] - 0.5) * aspect, p[1] - 0.5];
}

export function projectPoint(plan: IntroPlan, pose: Pose, p: Vec2): Vec2 {
  const s = plan.focal / pose.z;
  return [plan.viewport.w / 2 + (p[0] - pose.x) * s, plan.viewport.h / 2 + (p[1] - pose.y) * s];
}

export function projectQuad(plan: IntroPlan, pose: Pose, quad: Quad2): Quad2 {
  return quad.map(p => projectPoint(plan, pose, p)) as Quad2;
}

export function rectCorners(r: Rect): Quad2 {
  return [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x + r.w, r.y + r.h],
    [r.x, r.y + r.h],
  ];
}

export function lerpQuad(a: Quad2, b: Quad2, t: number): Quad2 {
  return a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]) as Quad2;
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}

/**
 * Works out where the camera starts and where it has to end so the site,
 * drawn on the monitor, exactly fills the tube.
 *
 * @param viewport - Stage size in CSS pixels.
 * @param tube - The site's final box inside the stage.
 * @param photoAspect - Photo width / height.
 * @param screen - Monitor corners as image fractions.
 * @param screenAspect - Real aspect of the monitor picture. Estimated when omitted.
 */
export function planIntro(
  viewport: { w: number; h: number },
  tube: Rect,
  photoAspect: number,
  screen: Quad,
  screenAspect?: number
): IntroPlan {
  const focal = viewport.h / 2 / Math.tan((INTRO_FOV * Math.PI) / 360);
  const screenQuad = screen.map(p => toWorld(p, photoAspect)) as Quad2;
  const [tl, tr, br, bl] = screenQuad;

  const quadW = (dist(tl, tr) + dist(bl, br)) / 2;
  const quadH = (dist(tl, bl) + dist(tr, br)) / 2;
  const monitorAspect = screenAspect ?? quadW / quadH;
  const tubeAspect = tube.w / tube.h;

  // Contain the tube's aspect inside the monitor picture, so the site is
  // never stretched. The rest of the picture stays black glass.
  let u0 = 0;
  let u1 = 1;
  let v0 = 0;
  let v1 = 1;
  if (tubeAspect < monitorAspect) {
    const wf = tubeAspect / monitorAspect;
    u0 = 0.5 - wf / 2;
    u1 = 0.5 + wf / 2;
  } else {
    const hf = monitorAspect / tubeAspect;
    v0 = 0.5 - hf / 2;
    v1 = 0.5 + hf / 2;
  }
  const h = squareToQuad(screenQuad);
  const siteQuad: Quad2 = [applyMat3(h, u0, v0), applyMat3(h, u1, v0), applyMat3(h, u1, v1), applyMat3(h, u0, v1)];

  // End: the site's height on the monitor becomes the tube's height, and its
  // centre lands on the tube's centre.
  const siteH = (dist(siteQuad[0], siteQuad[3]) + dist(siteQuad[1], siteQuad[2])) / 2;
  const siteCentre = applyMat3(h, 0.5, 0.5);
  const endScale = tube.h / siteH;
  const end: Pose = {
    x: siteCentre[0] - (tube.x + tube.w / 2 - viewport.w / 2) / endScale,
    y: siteCentre[1] - (tube.y + tube.h / 2 - viewport.h / 2) / endScale,
    z: focal / endScale,
  };

  // Start: the photo covers the stage with a little overscan for parallax,
  // unless that would crop the monitor (portrait phones). Then the whole
  // monitor is shown and the photo sits as a band.
  const cover = Math.max(viewport.w / photoAspect, viewport.h) * 1.1;
  const fitMonitor = Math.min((0.86 * viewport.w) / quadW, (0.7 * viewport.h) / quadH);
  const startScale = Math.min(cover, fitMonitor, endScale * 0.6);
  const slackX = Math.max(0, (photoAspect - viewport.w / startScale) / 2);
  const slackY = Math.max(0, (1 - viewport.h / startScale) / 2);
  const start: Pose = {
    x: clamp(siteCentre[0], -slackX, slackX),
    y: clamp(siteCentre[1], -slackY, slackY),
    z: focal / startScale,
  };

  return { focal, fov: INTRO_FOV, aspect: photoAspect, start, end, screenQuad, siteQuad, viewport, tube };
}
