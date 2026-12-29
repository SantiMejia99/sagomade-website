// Makes thumbs/*.webp: each grid poster cut out of its near-black background, cropped to the object. Needs ffmpeg and
// cwebp. Run from the repo root:
//   node src/features/shell/make-thumbs.mjs public/videos/grid src/features/shell/thumbs
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
const [src, out] = process.argv.slice(2);
const W = 480,
  H = 376,
  S = 128;
for (const f of readdirSync(src).filter(f => f.endsWith('-poster.webp'))) {
  const px = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', `${src}/${f}`, '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: 1e8 }
  );
  const v = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) v[i] = Math.max(px[i * 3], px[i * 3 + 1], px[i * 3 + 2]);
  const edge = [];
  for (let x = 0; x < W; x++) edge.push(v[x], v[(H - 1) * W + x]);
  edge.sort((a, b) => a - b);
  const bg = edge[edge.length >> 1],
    lo = bg + 10,
    hi = bg + 46;
  // Flood the background in from the border through dark pixels only, so dark parts inside an object stay solid.
  const out_ = new Uint8Array(W * H),
    q = [];
  const add = i => {
    if (!out_[i] && v[i] < hi) {
      out_[i] = 1;
      q.push(i);
    }
  };
  for (let x = 0; x < W; x++) {
    add(x);
    add((H - 1) * W + x);
  }
  for (let y = 0; y < H; y++) {
    add(y * W);
    add(y * W + W - 1);
  }
  while (q.length) {
    const i = q.pop(),
      x = i % W;
    if (x) add(i - 1);
    if (x < W - 1) add(i + 1);
    if (i >= W) add(i - W);
    if (i < W * (H - 1)) add(i + W);
  }
  // Gaps the background shows through (between the star's points, inside the chair frame) are background too.
  const seen = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++)
    if (!out_[i] && !seen[i] && v[i] < bg + 6) {
      const part = [i];
      seen[i] = 1;
      for (let k = 0; k < part.length; k++)
        for (const j of [part[k] - 1, part[k] + 1, part[k] - W, part[k] + W])
          if (!seen[j] && !out_[j] && v[j] < bg + 6) {
            seen[j] = 1;
            part.push(j);
          }
      if (part.length > 24) {
        for (const j of part) out_[j] = 1;
        const ring = [...part];
        for (let d = 0; d < 2; d++)
          for (const j of ring.splice(0))
            for (const n of [j - 1, j + 1, j - W, j + W])
              if (!out_[n] && v[n] < hi) {
                out_[n] = 1;
                ring.push(n);
              }
      }
    }
  const rgba = Buffer.alloc(W * H * 4);
  let x0 = W,
    x1 = 0,
    y0 = H,
    y1 = 0;
  for (let i = 0; i < W * H; i++) {
    let a = out_[i] ? Math.min(1, Math.max(0, (v[i] - lo) / (hi - lo))) : 1;
    for (let c = 0; c < 3; c++)
      rgba[i * 4 + c] = a > 0 && a < 1 ? Math.min(255, Math.max(0, (px[i * 3 + c] - bg * (1 - a)) / a)) : px[i * 3 + c];
    rgba[i * 4 + 3] = a * 255;
  }
  // Tight box around rows and columns with real content, ignoring specks.
  const col = new Array(W).fill(0),
    row = new Array(H).fill(0);
  for (let i = 0; i < W * H; i++)
    if (rgba[i * 4 + 3] > 150) {
      col[i % W]++;
      row[(i / W) | 0]++;
    }
  x0 = col.findIndex(n => n > 2);
  x1 = W - 1 - [...col].reverse().findIndex(n => n > 2);
  y0 = row.findIndex(n => n > 2);
  y1 = H - 1 - [...row].reverse().findIndex(n => n > 2);
  const w = x1 - x0 + 1,
    h = y1 - y0 + 1;
  const png = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${W}x${H}`,
      '-i',
      '-',
      '-vf',
      `crop=${w}:${h}:${x0}:${y0},scale=${S}:${S}:force_original_aspect_ratio=decrease:flags=lanczos`,
      '-frames:v',
      '1',
      '-f',
      'image2pipe',
      '-c:v',
      'png',
      '-',
    ],
    { input: rgba, maxBuffer: 1e8 }
  );
  const name = f.replace('-poster.webp', '.webp');
  execFileSync('cwebp', ['-quiet', '-q', '86', '-alpha_q', '95', '-o', `${out}/${name}`, '--', '-'], { input: png });
  console.log(name, bg, `${w}x${h}`);
}
