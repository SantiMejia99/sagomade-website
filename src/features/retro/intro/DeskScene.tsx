/**
 * WebGL desk: the photo on a subdivided plane, pushed toward the camera by
 * its depth map. Loaded as its own chunk (three + r3f), only by the lab.
 *
 * The monitor picture is held flat at z = 0, so the camera maths in
 * camera.ts (which assumes a flat plane) stays exact where the site is
 * composited, and parallax only happens around it.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { type Pose, squareToQuad, type Quad2 } from './camera';
import { deskConfig } from './desk.config';

export interface DeskSceneProps {
  /** Mutable pose the intro driver writes every frame. */
  pose: { current: Pose };
  aspect: number;
  fov: number;
  onReady: () => void;
}

const vertex = /* glsl */ `
  uniform sampler2D uDepth;
  uniform float uScale;
  uniform float uD0;
  uniform mat3 uInv;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec2 f = vec2(uv.x, 1.0 - uv.y);
    float d = texture2D(uDepth, uv).r;
    vec3 q = uInv * vec3(f, 1.0);
    vec2 s = q.xy / q.z;
    vec2 e = min(s, 1.0 - s);
    float inside = q.z > 0.0 ? smoothstep(-0.05, 0.0, min(e.x, e.y)) : 0.0;
    float z = (d - uD0) * uScale * (1.0 - inside);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, z, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  void main() {
    gl_FragColor = texture2D(uMap, vUv);
  }
`;

function invert3(m: number[]) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    A / det,
    -(b * i - c * h) / det,
    (b * f - c * e) / det,
    B / det,
    (a * i - c * g) / det,
    -(a * f - c * d) / det,
    C / det,
    -(a * h - b * g) / det,
    (a * e - b * d) / det,
  ];
}

/** Depth value at the centre of the monitor, read once on the CPU. */
function sampleDepth(img: HTMLImageElement, x: number, y: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 0;
  ctx.drawImage(img, x * img.naturalWidth, y * img.naturalHeight, 1, 1, 0, 0, 1, 1);
  return ctx.getImageData(0, 0, 1, 1).data[0] / 255;
}

const flatDepth = () => {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};

function Desk({ pose, aspect, onReady }: Omit<DeskSceneProps, 'fov'>) {
  const [textures, setTextures] = useState<{ map: THREE.Texture; depth: THREE.Texture; d0: number } | null>(null);
  const camera = useThree(s => s.camera);
  const invalidate = useThree(s => s.invalidate);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const load = (url: string) => loader.loadAsync(url);
    const screen = deskConfig.screen;
    const cx = screen.reduce((s, p) => s + p[0], 0) / 4;
    const cy = screen.reduce((s, p) => s + p[1], 0) / 4;

    Promise.all([load(deskConfig.photo), deskConfig.depth ? load(deskConfig.depth).catch(() => null) : null]).then(
      ([map, depthTex]) => {
        if (cancelled) return;
        map.colorSpace = THREE.NoColorSpace;
        map.anisotropy = 4;
        const depth = depthTex ?? flatDepth();
        const d0 = depthTex ? sampleDepth(depthTex.image as HTMLImageElement, cx, cy) : 0;
        setTextures({ map, depth, d0 });
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const material = useMemo(() => {
    if (!textures) return null;
    const inv = invert3(squareToQuad(deskConfig.screen as unknown as Quad2));
    const m = new THREE.Matrix3();
    m.set(inv[0], inv[1], inv[2], inv[3], inv[4], inv[5], inv[6], inv[7], inv[8]);
    return new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uMap: { value: textures.map },
        uDepth: { value: textures.depth },
        uScale: { value: deskConfig.depth ? (deskConfig.depthScale ?? 0.3) : 0 },
        uD0: { value: textures.d0 },
        uInv: { value: m },
      },
    });
  }, [textures]);

  const geometry = useMemo(() => new THREE.PlaneGeometry(aspect, 1, 256, 160), [aspect]);

  useEffect(() => {
    if (!material) return;
    invalidate();
    const id = requestAnimationFrame(() => requestAnimationFrame(onReady));
    return () => cancelAnimationFrame(id);
  }, [material, invalidate, onReady]);

  useEffect(
    () => () => {
      geometry.dispose();
      material?.dispose();
      textures?.map.dispose();
      textures?.depth.dispose();
    },
    [geometry, material, textures]
  );

  useFrame(() => {
    const p = pose.current;
    // World y points down (image rows); three's points up.
    camera.position.set(p.x, -p.y, p.z);
    camera.lookAt(p.x, -p.y, 0);
  });

  if (!material) return null;
  return <mesh geometry={geometry} material={material} />;
}

export default function DeskScene({ pose, aspect, fov, onReady }: DeskSceneProps) {
  return (
    <Canvas
      flat
      linear
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov, near: 0.01, far: 50, position: [pose.current.x, -pose.current.y, pose.current.z] }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Desk pose={pose} aspect={aspect} onReady={onReady} />
    </Canvas>
  );
}
