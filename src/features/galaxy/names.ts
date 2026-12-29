import * as THREE from 'three';
import { DRAFT_CATEGORIES, pad2 } from './categories';

const W = 1024;
const H = 112;
const FONT = 60;

/** Size of a name's card, in project heights. */
export const NAME_SIZE = { w: 1.44, h: (1.44 * H) / W };

export type NameTexture = { texture: THREE.CanvasTexture; half: { value: number } };

/** Each category's name drawn once in the site's mono font; name in red, count in green, coloured by the shader. */
export function buildNames(anisotropy: number): { names: NameTexture[]; dispose: () => void } {
  let disposed = false;
  const names = DRAFT_CATEGORIES.map((category): NameTexture & { draw: () => void } => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = anisotropy;
    const half = { value: 0.5 };
    const draw = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      const name = `${category.name.toUpperCase()} `;
      const count = pad2(category.projects.length);
      let size = FONT;
      const measure = () => {
        ctx.font = `${size}px 'Geist Mono Variable', ui-monospace, monospace`;
        return ctx.measureText(name + count).width;
      };
      let width = measure();
      if (width > W * 0.94) {
        size *= (W * 0.94) / width;
        width = measure();
      }
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f00';
      ctx.fillText(name, (W - width) / 2, H / 2 + 3);
      ctx.fillStyle = '#0f0';
      ctx.fillText(count, (W - width) / 2 + ctx.measureText(name).width, H / 2 + 3);
      half.value = width / W / 2;
      texture.needsUpdate = true;
    };
    draw();
    return { texture, half, draw };
  });
  // The font may still be on its way: draw again once it is here.
  void document.fonts?.load(`${FONT}px 'Geist Mono Variable'`).then(() => {
    if (!disposed) names.forEach(n => n.draw());
  });
  return {
    names,
    dispose: () => {
      disposed = true;
      names.forEach(n => n.texture.dispose());
    },
  };
}
