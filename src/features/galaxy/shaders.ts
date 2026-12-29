import { CLIP_ASPECT } from './layout';
import { LENS_GLSL } from './lens';

const VOID = 'vec3(0.051)';
const PAPER = 'vec3(0.957, 0.937, 0.914)';

const CAMERA_GLSL = /* glsl */ `
  uniform vec3 uRight;
  uniform vec3 uUp;
  uniform vec3 uBack;
  vec3 toView(vec3 d) { // d: relative to the camera
    return vec3(dot(d, uRight), dot(d, uUp), dot(d, uBack));
  }
`;

/* A project: its whole clip, bent by the lens because the card is made of many small pieces. The clip's background is
   the same colour as the page and is removed around the artwork, so there is no box and nothing is cut off. */
export const clipVertex = /* glsl */ `
  ${LENS_GLSL}
  attribute vec3 iCenter; // in view space
  attribute vec3 iState; // open, brightness, scale
  varying vec2 vUv;
  varying vec2 vEdge;
  varying vec2 vState;
  void main() {
    vUv = uv;
    vState = iState.xy;
    gl_Position = lens(iCenter + vec3(position.xy * vec2(${CLIP_ASPECT.toFixed(5)}, 1.0) * iState.z, 0.0));
    vEdge = gl_Position.xy;
  }
`;

export const clipFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uReady;
  uniform float uTime;
  uniform float uFringe;
  varying vec2 vUv;
  varying vec2 vEdge;
  varying vec2 vState;
  const float ASPECT = ${CLIP_ASPECT.toFixed(5)};

  float noise(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float peak(vec3 c) {
    return max(c.r, max(c.g, c.b));
  }

  void main() {
    float open = vState.x;
    float bright = vState.y;
    vec2 q = (vUv - 0.5) * vec2(ASPECT, 1.0);
    vec2 d = abs(q) - vec2(ASPECT * 0.5, 0.5) + 0.075;
    float edge = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.075;
    float frame = clamp(-edge / 0.012, 0.0, 1.0);
    if (frame <= 0.0) discard;

    vec2 uvMap = vec2(vUv.x, 1.0 - vUv.y);
    vec2 split = vEdge * uFringe * vec2(1.0, -1.0);
    vec3 color = vec3(
      texture2D(uMap, uvMap + split).r,
      texture2D(uMap, uvMap).g,
      texture2D(uMap, uvMap - split).b
    );
    // The artwork's outline. Blurred copies fill dark areas inside it, so nothing shows through a black can or cover.
    float art = max(
      smoothstep(0.058, 0.085, peak(color)),
      max(
        smoothstep(0.065, 0.12, peak(textureLod(uMap, uvMap, 3.0).rgb)),
        smoothstep(0.09, 0.2, peak(textureLod(uMap, uvMap, 4.3).rgb))
      )
    );
    // Artwork that runs out of its own frame fades out instead of ending in a hard cut.
    art *= smoothstep(0.0, 0.09, min(ASPECT * 0.5 - abs(q.x), 0.5 - abs(q.y)));
    float matte = max(art, open);

    // Not loaded yet: a dead channel.
    float snow = 0.05 + 0.05 * noise(floor(vUv * vec2(96.0, 76.0)) + floor(uTime * 14.0));
    color = mix(vec3(snow), color, uReady);
    matte = mix(1.0, matte, uReady);

    // Brighten or dim the picture, never the void around it.
    color = ${VOID} + (color - ${VOID}) * bright;
    // Room for the readout, on the project itself.
    color = mix(color, ${VOID}, open * smoothstep(0.6, 0.14, vUv.y) * 0.9);
    // The rim of the glass.
    color += ${PAPER} * 0.16 * open * smoothstep(-0.012, -0.004, edge);
    gl_FragColor = vec4(color, frame * matte);
  }
`;

/* A category's name, in its cell. Red channel: name; green: count. Pointed at, it inverts like a selected line. */
export const nameVertex = /* glsl */ `
  ${LENS_GLSL}
  uniform vec2 uSize;
  attribute vec3 iCenter;
  attribute vec3 iState; // selected, brightness, scale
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
  uniform float uHalf; // half width of the text, as a share of the texture
  varying vec2 vUv;
  varying vec2 vState;
  void main() {
    vec2 ink = texture2D(uMap, vUv).rg;
    vec2 e = vec2(uHalf + 0.018, 0.42) - abs(vUv - 0.5);
    vec2 soft = clamp(e / fwidth(vUv) + 0.5, 0.0, 1.0);
    float box = soft.x * soft.y * vState.x;
    float text = ink.r + ink.g * mix(0.62, 1.0, vState.x);
    vec3 color = mix(${PAPER}, mix(${PAPER}, ${VOID}, min(text, 1.0)), step(0.001, box));
    // Clear the branches behind the name, so nothing runs through the letters.
    vec2 off = max(abs(vUv - 0.5) - vec2(uHalf, 0.22), 0.0) / vec2(0.035, 0.28);
    float backing = 1.0 - smoothstep(0.0, 1.0, length(off));
    float ink_ = min(text, 1.0) * vState.y;
    color = mix(mix(${VOID}, color, ink_), color, step(0.001, box));
    gl_FragColor = vec4(color, max(max(ink_, backing), box));
  }
`;

/* Neurons: tapered ribbons that sway slightly, with signals running outward from the category. */
export const neuronVertex = (categories: number) => /* glsl */ `
  ${LENS_GLSL}
  ${CAMERA_GLSL}
  attribute vec4 aRibbon; // direction x, y | side | half width
  attribute vec4 aSignal; // distance along | length | phase | category
  attribute vec2 aStrength; // faded out over projects | uncut
  uniform float uUncut;
  attribute vec3 iOffset; // this copy of the block, relative to the camera
  uniform float uTime;
  uniform float uHeight; // CSS px
  uniform float uScale;
  uniform float uSway;
  uniform float uBright;
  uniform float uSoft;
  uniform float uFire[${categories}]; // how strongly each category is firing
  uniform float uOthers;
  varying float vSide;
  varying float vAlpha;
  varying vec3 vSignal; // distance along, length, phase
  varying float vFire;
  void main() {
    vec2 p = position.xy;
    p += uSway * vec2(sin(uTime * 0.6 + p.y * 2.7 + p.x), cos(uTime * 0.47 + p.x * 2.3 - p.y));
    vec3 v = toView(iOffset + vec3(p * uScale, 0.0));
    float unit = uFocal * uHeight * 0.5 / max(0.2, length(v)) * uScale; // px per project height, here
    float half_ = aRibbon.w * uSoft;
    // Never thinner than a hair on screen: keep the width and fade instead.
    float shown = max(half_, 0.62 / unit);
    vec2 normal = vec2(-aRibbon.y, aRibbon.x);
    v = toView(iOffset + vec3((p + normal * aRibbon.z * shown) * uScale, 0.0));
    gl_Position = lens(v);
    vFire = 0.0;
    int category = int(aSignal.w);
    for (int i = 0; i < ${categories}; i++) if (i == category) vFire = uFire[i];
    vSide = aRibbon.z;
    vSignal = aSignal.xyz;
    vAlpha = mix(aStrength.x, aStrength.y, uUncut) * uBright * mix(0.35, 1.0, min(1.0, half_ / shown)) * mix(uOthers, 1.0, vFire);
    vAlpha *= 1.0 + vFire * 0.7;
  }
`;

export const neuronFragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uCalm;
  uniform float uFired;
  uniform float uEdge;
  varying float vSide;
  varying float vAlpha;
  varying vec3 vSignal;
  varying float vFire;
  float signal(float rate, float phase) {
    float span = vSignal.y + 1.6;
    float front = fract(uTime * rate / max(0.6, vSignal.y) + phase) * span;
    float behind = front - vSignal.x;
    // A bright head and a short tail.
    return behind < 0.0 ? smoothstep(-0.05, 0.0, behind) : exp(-behind * 9.0);
  }
  void main() {
    float s = signal(uCalm, vSignal.z);
    if (vFire > 0.01) s = max(s, vFire * signal(uFired, vSignal.z));
    float body = smoothstep(1.0, uEdge, abs(vSide));
    gl_FragColor = vec4(${PAPER}, clamp(vAlpha * (1.0 + 2.2 * s), 0.0, 1.0) * body);
  }
`;
