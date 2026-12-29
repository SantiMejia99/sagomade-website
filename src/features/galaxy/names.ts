import * as THREE from 'three';
import { DRAFT_CATEGORIES, pad2 } from './categories';
import { CLIP_ASPECT } from './layout';

const W = 1024;
const H = Math.round(W / CLIP_ASPECT);
const FONT = 148;
const LINE = 1.12;

/** Each category's name as large type filling a cell, one word per line, in the site's mono font. */
export function buildNames(anisotropy: number): { textures: THREE.CanvasTexture[]; dispose: () => void } {
  let disposed = false;
  const names = DRAFT_CATEGORIES.map(category => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = anisotropy;
    const draw = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      // Short words such as AND share a line with the next one when it fits.
      const lines: string[] = [];
      for (const word of category.name.toUpperCase().split(' ')) {
        const last = lines[lines.length - 1];
        if (last && last.length <= 3 && last.length + word.length < 9) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
      }
      const font = (size: number) => `${size}px 'Geist Mono Variable', ui-monospace, monospace`;
      ctx.font = font(FONT);
      const widest = Math.max(...lines.map(l => ctx.measureText(l).width));
      const size = FONT * Math.min(1, (W * 0.96) / widest);
      const step = size * LINE;
      const small = size * 0.42;
      const top = (H - lines.length * step - small * 1.5) / 2;
      const left = (W - Math.min(W * 0.96, widest)) / 2;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f00';
      ctx.font = font(size);
      lines.forEach((l, i) => ctx.fillText(l, left, top + step * (i + 0.5)));
      ctx.fillStyle = '#0f0';
      ctx.font = font(small);
      const n = category.projects.length;
      ctx.fillText(`${pad2(n)} ${n === 1 ? 'PROJECT' : 'PROJECTS'}`, left + size * 0.04, top + step * lines.length + small * 0.9); // prettier-ignore
      texture.needsUpdate = true;
    };
    draw();
    return { texture, draw };
  });
  // The font may still be on its way: draw again once it is here.
  void document.fonts?.load(`${FONT}px 'Geist Mono Variable'`).then(() => {
    if (!disposed) names.forEach(n => n.draw());
  });
  return {
    textures: names.map(n => n.texture),
    dispose: () => {
      disposed = true;
      names.forEach(n => n.texture.dispose());
    },
  };
}
