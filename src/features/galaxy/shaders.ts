import { CLIP_ASPECT } from './layout';
import { LENS_GLSL } from './lens';

const CAMERA_GLSL = /* glsl */ `
  uniform vec3 uEye;
  uniform vec3 uRight;
  uniform vec3 uUp;
  uniform vec3 uBack;
  vec3 toView(vec3 p) {
    vec3 d = p - uEye;
    return vec3(dot(d, uRight), dot(d, uUp), dot(d, uBack));
  }
`;

/* A project: a card that always faces the camera, bent by the lens because it is made of many small pieces. It is a
   soft disc in the void, and opens into the full rounded screen when active. */
export const clipVertex = /* glsl */ `
  ${LENS_GLSL}
  uniform vec3 uCenter;
  uniform float uScale;
  varying vec2 vUv;
  varying vec2 vEdge;
  void main() {
    vUv = uv;
    gl_Position = lens(uCenter + vec3(position.xy * vec2(${CLIP_ASPECT.toFixed(5)}, 1.0) * uScale, 0.0));
    vEdge = gl_Position.xy;
  }
`;

export const clipFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uOpen;
  uniform float uBright;
  uniform float uScrim;
  uniform float uReady;
  uniform float uTime;
  uniform float uFringe;
  varying vec2 vUv;
  varying vec2 vEdge;
  const float ASPECT = ${CLIP_ASPECT.toFixed(5)};

  float noise(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec2 q = (vUv - 0.5) * vec2(ASPECT, 1.0);
    vec2 halfSize = mix(vec2(0.5), vec2(ASPECT * 0.5, 0.5), uOpen);
    float radius = mix(0.5, 0.075, uOpen);
    vec2 d = abs(q) - halfSize + radius;
    float edge = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - radius;
    float alpha = clamp(-edge / mix(0.15, 0.01, uOpen), 0.0, 1.0);
    if (alpha <= 0.0) discard;

    vec2 uvMap = vec2(vUv.x, 1.0 - vUv.y);
    vec2 split = vEdge * uFringe * vec2(1.0, -1.0);
    vec3 color = vec3(
      texture2D(uMap, uvMap + split).r,
      texture2D(uMap, uvMap).g,
      texture2D(uMap, uvMap - split).b
    );
    // Not loaded yet: a dead channel.
    float snow = 0.05 + 0.07 * noise(floor(vUv * vec2(96.0, 76.0)) + floor(uTime * 14.0));
    color = mix(vec3(snow), color, uReady);

    // Brighten or dim the picture, never the void around it.
    color = vec3(0.051) + (color - 0.051) * uBright;
    // Room for the readout, on the project itself.
    color = mix(color, vec3(0.051), uScrim * smoothstep(0.66, 0.16, vUv.y) * 0.9);
    // The rim of the glass.
    color += vec3(0.957, 0.937, 0.914) * 0.16 * uOpen * smoothstep(-0.012, -0.004, edge);
    gl_FragColor = vec4(color, alpha);
  }
`;

/* Dust: square pixels, like the rest of the site's retro touches. */
export const dustVertex = /* glsl */ `
  ${LENS_GLSL}
  ${CAMERA_GLSL}
  attribute vec3 aInfo; // size, brightness, phase
  uniform float uTime;
  uniform float uPixel; // device pixels per CSS pixel
  uniform float uHeight; // CSS pixels
  uniform float uDim;
  varying float vAlpha;
  void main() {
    vec3 v = toView(position);
    gl_Position = lens(v);
    float depth = length(v);
    float size = aInfo.x * 0.014 * uFocal * uHeight * 0.5 / depth;
    gl_PointSize = max(1.0, floor(clamp(size, 1.0, 3.4) * uPixel));
    float twinkle = 0.72 + 0.28 * sin(uTime * 0.9 + aInfo.z * 4.0);
    // Specks about to hit the lens fade instead of popping.
    float near = smoothstep(0.25, 1.1, depth);
    vAlpha = aInfo.y * twinkle * uDim * near * clamp(size + 0.35, 0.35, 1.0);
    if (v.z > -0.05) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const dustFragment = /* glsl */ `
  precision mediump float;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(0.957, 0.937, 0.914, vAlpha);
  }
`;

/* Synapses: thin lines with a pulse running along them. */
export const linkVertex = /* glsl */ `
  ${LENS_GLSL}
  ${CAMERA_GLSL}
  attribute vec3 aInfo; // position along the line, phase, strength
  uniform float uTime;
  uniform float uDim;
  varying float vAlong;
  varying float vPulse;
  varying float vAlpha;
  void main() {
    vec3 v = toView(position);
    gl_Position = lens(v);
    vAlong = aInfo.x;
    vPulse = fract(uTime * 0.11 + aInfo.y) * 1.5 - 0.25;
    vAlpha = aInfo.z * uDim * smoothstep(0.1, 0.6, -v.z);
  }
`;

export const linkFragment = /* glsl */ `
  precision mediump float;
  varying float vAlong;
  varying float vPulse;
  varying float vAlpha;
  void main() {
    float pulse = smoothstep(0.09, 0.0, abs(vAlong - vPulse));
    gl_FragColor = vec4(0.957, 0.937, 0.914, vAlpha * (0.13 + 0.75 * pulse));
  }
`;
