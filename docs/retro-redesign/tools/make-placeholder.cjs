/**
 * Draws the placeholder desk scene and its depth map.
 *
 *   NODE_PATH=<dir with playwright>/node_modules CHROME_PATH=<chrome binary> \
 *     node docs/retro-redesign/tools/make-placeholder.cjs
 *
 * Writes public/intro/desk-placeholder.jpg (2000x1333) and
 * public/intro/desk-placeholder-depth.jpg (1000x667, white = near).
 * The monitor screen corners printed at the end are the ones in
 * src/features/retro/intro/desk.config.ts.
 */
const path = require('path');
const { chromium } = require('playwright');

const W = 2000;
const H = 1333;
const DESK_Y = 880;

// Sago palette (tokens/sago_colors.json).
const ink = { 950: '#0d0d0f', 900: '#232325', 800: '#373739', 700: '#515153', 600: '#6e6e71' };
const paper = { 100: '#e8e4df', 200: '#d6d3cf', 300: '#bab8b6', 500: '#969695', 800: '#4c4c4c' };
const coral = { 300: '#fbaa8b', 500: '#ec794a', 700: '#a54f2c', 900: '#643421', 950: '#442519' };
const blue = { 300: '#80c7d3', 700: '#006775' };
const amber = { 200: '#f8dd8c' };
const green = { 600: '#009747', 800: '#005b29' };

/** Desk depth at an image row: far edge 0.40, bottom of frame 1.0. */
const deskDepth = y => 0.4 + ((y - DESK_Y) / (H - DESK_Y)) * 0.6;
const grey = d => {
  const v = Math.round(Math.max(0, Math.min(1, d)) * 255);
  return `rgb(${v},${v},${v})`;
};

const SCREEN = [
  [668, 262],
  [1340, 270],
  [1336, 652],
  [672, 660],
];
const pts = a => a.map(p => p.join(',')).join(' ');
const grow = (quad, by) => {
  const cx = quad.reduce((s, p) => s + p[0], 0) / 4;
  const cy = quad.reduce((s, p) => s + p[1], 0) / 4;
  return quad.map(([x, y]) => [x + Math.sign(x - cx) * by, y + Math.sign(y - cy) * by]);
};

/** Each shape: svg markup for the photo, and markup for the depth map. */
function scene(mode) {
  const photo = mode === 'photo';
  const out = [];
  const add = (photoSvg, depthSvg) => out.push(photo ? photoSvg : depthSvg);
  const flat = (shape, fill, depth) => add(shape(fill), shape(grey(depth)));

  // Wall
  add(
    `<rect width="${W}" height="${DESK_Y}" fill="url(#wall)"/>`,
    `<rect width="${W}" height="${DESK_Y}" fill="${grey(0.08)}"/>`
  );
  // Lamp glow on the wall
  add(`<ellipse cx="430" cy="470" rx="620" ry="520" fill="url(#glow)"/>`, '');

  // Poster
  flat(f => `<rect x="150" y="120" width="290" height="380" fill="${f}"/>`, paper[100], 0.09);
  add(
    `<circle cx="295" cy="270" r="92" fill="${coral[500]}"/>
     <rect x="176" y="400" width="238" height="6" fill="${ink[950]}"/>
     <rect x="176" y="424" width="150" height="6" fill="${ink[950]}"/>
     <rect x="176" y="448" width="196" height="6" fill="${ink[950]}"/>`,
    ''
  );

  // Shelf and books
  flat(f => `<rect x="1440" y="250" width="470" height="20" fill="${f}"/>`, ink[700], 0.14);
  const books = [
    [1470, 96, 34, coral[700]],
    [1508, 120, 28, paper[300]],
    [1540, 108, 40, blue[700]],
    [1584, 132, 26, ink[600]],
    [1614, 100, 36, paper[500]],
    [1700, 86, 120, coral[900]],
  ];
  for (const [x, h, w, c] of books) {
    flat(f => `<rect x="${x}" y="${250 - h}" width="${w}" height="${h}" fill="${f}"/>`, c, 0.16);
  }

  // Desk
  add(
    `<rect y="${DESK_Y}" width="${W}" height="${H - DESK_Y}" fill="url(#desk)"/>
     <rect y="${DESK_Y}" width="${W}" height="5" fill="${coral[300]}" opacity="0.25"/>`,
    `<rect y="${DESK_Y}" width="${W}" height="${H - DESK_Y}" fill="url(#deskDepth)"/>`
  );

  // Speaker
  flat(f => `<rect x="474" y="610" width="128" height="278" fill="${f}"/>`, ink[900], 0.4);
  add(
    `<circle cx="538" cy="800" r="42" fill="${ink[950]}" stroke="${ink[700]}" stroke-width="3"/>
     <circle cx="538" cy="680" r="20" fill="${ink[950]}" stroke="${ink[700]}" stroke-width="3"/>`,
    ''
  );

  // Monitor: stand, bezel, screen
  flat(f => `<rect x="962" y="690" width="86" height="180" fill="${f}"/>`, ink[800], 0.41);
  flat(f => `<ellipse cx="1005" cy="886" rx="196" ry="26" fill="${f}"/>`, ink[800], 0.41);
  flat(f => `<polygon points="${pts(grow(SCREEN, 26))}" fill="${f}"/>`, ink[900], 0.42);
  flat(f => `<polygon points="${pts(SCREEN)}" fill="${f}"/>`, ink[950], 0.42);
  add(`<polygon points="${pts(SCREEN)}" fill="url(#glass)"/>`, '');

  // Lamp
  flat(f => `<ellipse cx="300" cy="902" rx="92" ry="20" fill="${f}"/>`, ink[800], 0.43);
  flat(
    f => `<polyline points="300,900 250,620 420,440" fill="none" stroke="${f}" stroke-width="14" stroke-linejoin="round"/>`,
    ink[700],
    0.43
  );
  flat(f => `<polygon points="360,392 500,452 470,520 330,460" fill="${f}"/>`, paper[200], 0.44);
  add(`<ellipse cx="400" cy="492" rx="70" ry="16" fill="${amber[200]}" opacity="0.9"/>`, '');

  // Plant
  for (const [cx, cy, rx, ry, rot, c] of [
    [1660, 640, 46, 130, -24, green[800]],
    [1760, 620, 46, 140, 20, green[800]],
    [1708, 590, 44, 150, 0, green[600]],
  ]) {
    flat(
      f => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="${f}"/>`,
      c,
      0.44
    );
  }
  flat(f => `<polygon points="1632,740 1790,740 1766,900 1656,900" fill="${f}"/>`, coral[700], 0.43);

  // Keyboard
  const kb = [
    [690, 1000],
    [1310, 1000],
    [1366, 1136],
    [634, 1136],
  ];
  add(
    `<polygon points="${pts(kb)}" fill="${paper[200]}"/>` +
      [0, 1, 2, 3]
        .map(r => {
          const y = 1016 + r * 30;
          const inset = 30 - r * 12;
          return `<rect x="${690 + inset - r * 4}" y="${y}" width="${620 - inset * 2 + r * 8}" height="18" fill="${ink[800]}" opacity="0.55"/>`;
        })
        .join(''),
    `<polygon points="${pts(kb)}" fill="url(#deskDepth)"/><polygon points="${pts(kb)}" fill="#fff" opacity="0.06"/>`
  );

  // Mouse
  flat(f => `<ellipse cx="1486" cy="1078" rx="50" ry="64" fill="${f}"/>`, paper[100], deskDepth(1078) + 0.03);

  // Mug
  flat(f => `<rect x="1560" y="930" width="84" height="96" rx="6" fill="${f}"/>`, blue[300], deskDepth(1026));
  add(`<ellipse cx="1602" cy="932" rx="42" ry="9" fill="${ink[900]}"/>`, '');

  // Label
  add(
    `<text x="1000" y="150" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="34"
       letter-spacing="6" fill="${paper[300]}" opacity="0.7">PLACEHOLDER DESK / REPLACE WITH PHOTO</text>
     <text x="1000" y="196" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="20"
       letter-spacing="4" fill="${paper[500]}" opacity="0.7">public/intro/desk-placeholder.jpg</text>`,
    ''
  );

  return out.join('\n');
}

function svg(mode) {
  const blur = mode === 'depth' ? ' filter="url(#soft)"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${ink[900]}"/><stop offset="1" stop-color="${ink[800]}"/>
    </linearGradient>
    <radialGradient id="glow">
      <stop offset="0" stop-color="${amber[200]}" stop-opacity="0.34"/>
      <stop offset="1" stop-color="${amber[200]}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="desk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${coral[900]}"/><stop offset="1" stop-color="${coral[950]}"/>
    </linearGradient>
    <linearGradient id="deskDepth" gradientUnits="userSpaceOnUse" x1="0" y1="${DESK_Y}" x2="0" y2="${H}">
      <stop offset="0" stop-color="${grey(0.4)}"/><stop offset="1" stop-color="${grey(1)}"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${paper[100]}" stop-opacity="0.08"/>
      <stop offset="0.5" stop-color="${paper[100]}" stop-opacity="0"/>
    </linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="5"/></filter>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/>
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.06 0"/>
    </filter>
  </defs>
  <g${blur}>${scene(mode)}</g>
  ${mode === 'photo' ? `<rect width="${W}" height="${H}" filter="url(#grain)"/>` : ''}
</svg>`;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const outDir = path.resolve(__dirname, '../../../public/intro');
  for (const [mode, file, scale, quality] of [
    ['photo', 'desk-placeholder.jpg', 1, 80],
    ['depth', 'desk-placeholder-depth.jpg', 0.5, 80],
  ]) {
    const page = await browser.newPage({ viewport: { width: W * scale, height: Math.round(H * scale) } });
    await page.setContent(
      `<body style="margin:0;background:#000"><div style="width:${W}px;transform:scale(${scale});transform-origin:0 0">${svg(mode)}</div>`
    );
    await page.screenshot({ path: path.join(outDir, file), type: 'jpeg', quality });
    await page.close();
  }
  await browser.close();
  console.log('screen corners (fractions of width, height):');
  for (const [x, y] of SCREEN) console.log(`  [${(x / W).toFixed(4)}, ${(y / H).toFixed(4)}]`);
})();
