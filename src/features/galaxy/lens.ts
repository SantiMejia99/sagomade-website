import { GALAXY } from './config';

/**
 * The fish-eye. Instead of filtering a flat picture, every point is projected through a real fish-eye lens: its
 * distance from the centre of the screen depends on its angle from the view axis, r = focal * sin(b * angle) / b.
 * The vertex shader (LENS_GLSL) and the pointer maths here use the same formula, so what you see is what you hit.
 */
export const BULGE = Math.max(0.001, GALAXY.lens.bulge);

/** Focal length in half screen heights, for a given width / height. */
export function focalLength(aspect: number) {
  const corner = Math.hypot(aspect, 1);
  return (corner * BULGE) / Math.sin(BULGE * ((GALAXY.lens.cornerAngle * Math.PI) / 180));
}

export const angleToRadius = (angle: number, focal: number) =>
  (focal * Math.sin(Math.min(BULGE * angle, Math.PI / 2))) / BULGE;

export const radiusToAngle = (radius: number, focal: number) =>
  Math.asin(Math.min(1, (radius * BULGE) / focal)) / BULGE;

export const LENS_GLSL = /* glsl */ `
  uniform float uFocal;
  uniform float uAspect;
  const float BULGE = ${BULGE.toFixed(4)};
  // v: a point in view space, camera at the origin looking down -z.
  vec4 lens(vec3 v) {
    float l = length(v.xy);
    float angle = atan(l, -v.z);
    float r = uFocal * sin(min(BULGE * angle, 1.5708)) / BULGE;
    vec2 p = l > 1e-5 ? v.xy / l * r : vec2(0.0);
    return vec4(p.x / uAspect, p.y, 0.0, 1.0);
  }
`;
