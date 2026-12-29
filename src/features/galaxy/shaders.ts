import { GALAXY } from './config';
import { CLIP_ASPECT } from './layout';
import { LENS_GLSL } from './lens';

const VOID = 'vec3(0.051)';
const PAPER = 'vec3(0.957, 0.937, 0.914)';

/* A project: its whole clip, bent by the lens because the card is made of many small pieces. The clip's background is
   the same colour as the page and is removed around the artwork, so there is no box: only the work, floating. */
export const clipVertex = /* glsl */ `
  ${LENS_GLSL}
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uTurn; // toward the pointer x, y | idle turning
  attribute vec3 iCenter; // in view space
  attribute vec3 iState; // blur, brightness, scale
  varying vec2 vUv;
  varying vec2 vEdge;
  varying vec2 vState;
  void main() {
    vUv = uv;
    vState = iState.xy;
    vec3 p = vec3(position.xy * vec2(${CLIP_ASPECT.toFixed(5)}, 1.0) * iState.z, 0.0);
    // Weightless: each one bobs in its own time, and the one you are at slowly turns.
    float t = uTime + uPhase * 7.3;
    vec2 a = uTurn.xy + uTurn.z * vec2(sin(t * 0.43), cos(t * 0.31));
    float roll = uTurn.z * 0.35 * sin(t * 0.27);
    p.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * p.xy;
    p = vec3(p.x * cos(a.x), p.y, -p.x * sin(a.x));
    p = vec3(p.x, p.y * cos(a.y) - p.z * sin(a.y), p.y * sin(a.y) + p.z * cos(a.y));
    p.y += ${GALAXY.space.bob.toFixed(4)} * sin(t * 0.7) * iState.z;
    gl_Position = lens(iCenter + p);
    vEdge = gl_Position.xy;
  }
`;

export const clipFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uReady;
  uniform float uKey; // how light this clip's own background gets
  uniform float uFringe;
  varying vec2 vUv;
  varying vec2 vEdge;
  varying vec2 vState;
  const float ASPECT = ${CLIP_ASPECT.toFixed(5)};

  float peak(vec3 c) {
    return max(c.r, max(c.g, c.b));
  }

  void main() {
    float blur = vState.x;
    vec2 q = (vUv - 0.5) * vec2(ASPECT, 1.0);
    vec2 uvMap = vec2(vUv.x, 1.0 - vUv.y);
    vec2 split = vEdge * uFringe * vec2(1.0, -1.0);
    vec3 color = vec3(
      texture2D(uMap, uvMap + split, blur).r,
      texture2D(uMap, uvMap, blur).g,
      texture2D(uMap, uvMap - split, blur).b
    );
    // The artwork's outline. Blurred copies fill dark areas inside it, so nothing shows through a black can or cover.
    float art = max(
      smoothstep(0.058, 0.085, peak(color) - uKey),
      step(uKey, 0.0) * max(
        smoothstep(0.065, 0.12, peak(textureLod(uMap, uvMap, 3.0).rgb)),
        smoothstep(0.09, 0.2, peak(textureLod(uMap, uvMap, 4.3).rgb))
      )
    );
    // Artwork that runs out of its own frame fades out instead of ending in a hard cut.
    art *= smoothstep(0.0, 0.09, min(ASPECT * 0.5 - abs(q.x), 0.5 - abs(q.y)));
    // Brighten or dim the picture, never the void around it.
    color = ${VOID} + (color - ${VOID}) * vState.y;
    gl_FragColor = vec4(color, art * uReady);
  }
`;

/* A category's name, set as large type in a cell of its own. Red channel: name; green: how many projects. */
export const nameVertex = /* glsl */ `
  ${LENS_GLSL}
  uniform vec2 uSize;
  attribute vec3 iCenter;
  attribute vec3 iState; // unused, brightness, scale
  varying vec2 vUv;
  varying vec2 vState;
  void main() {
    vUv = uv;
    vState = iState.xy;
    gl_Position = lens(iCenter + vec3(position.xy * uSize * iState.z, 0.0));
  }
`;

export const nameFragment = /* glsl */ `
  precision mediump float;
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying vec2 vState;
  void main() {
    vec2 ink = texture2D(uMap, vUv).rg;
    gl_FragColor = vec4(${PAPER}, min(1.0, ink.r + ink.g * 0.5) * vState.y);
  }
`;
