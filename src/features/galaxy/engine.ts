import * as THREE from 'three';
import { VOID } from '@/components/playground/void-config';
import { DRAFT_CATEGORIES, galaxyProjects } from './categories';
import { ClipPool } from './clips';
import { GALAXY } from './config';
import {
  CELL_H,
  CELL_W,
  cellX,
  cellY,
  CLIP_ASPECT,
  COLS,
  contentAt,
  nearestCell,
  ROWS,
  SHIFT,
  type Cell,
} from './layout';
import { buildNames, NAME_SIZE } from './names';
import { buildNeurons, NAME_Y, NEURON_STRIDE } from './neurons';
import { Rig, type Level, type Projected } from './rig';
import { clipFragment, clipVertex, nameFragment, nameVertex, neuronFragment, neuronVertex } from './shaders';

export type View = {
  level: Level;
  /** Index of the project the readout is on, or null, and which copy of it. */
  active: number | null;
  activeKey: string;
  /** Index of the category that is firing, or null. */
  fired: number | null;
  touch: boolean;
};

type Callbacks = {
  onView: (view: View) => void;
  onOpen: (projectId: number) => void;
  onTravel: () => void;
  onFail: () => void;
};

/** Many copies of one card, drawn in one go. */
type Batch = {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  center: THREE.InstancedBufferAttribute;
  state: THREE.InstancedBufferAttribute;
  count: number;
};

const CAPACITY = 40; // copies of one project (or name) on screen at once
const BLOCKS = 120;

/** The last project opened, so coming back from its page returns you to where you left. */
let lastPlace: { level: Level; cell: Cell } | null = null;

const vec3 = () => ({ value: new THREE.Vector3() });
const keyOf = (cell: Cell) => `${cell.col}:${cell.row}`;
const same = (a: Cell | null, b: Cell | null) => a === b || (!!a && !!b && a.col === b.col && a.row === b.row);

export class GalaxyEngine {
  readonly rig = new Rig();
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.Camera();
  private readonly clips: ClipPool;
  private readonly cards: Batch[];
  private readonly names: Batch[];
  private readonly nameArt: ReturnType<typeof buildNames>;
  private readonly neurons: { batch: Batch; scale: number; z: number }[] = [];
  private readonly phone: boolean;
  private pixelRatio = 1;
  private slowFrames = 0;

  private readonly shared = {
    uRight: vec3(),
    uUp: vec3(),
    uBack: vec3(),
    uFocal: { value: 1 },
    uAspect: { value: 1 },
    uTime: { value: 0 },
    uHeight: { value: 1 },
    uFire: { value: new Float32Array(Math.max(1, DRAFT_CATEGORIES.length)) },
    uOthers: { value: 1 },
  };

  private raf = 0;
  private last = 0;
  private time = 0;
  private playedAt = 0;
  private readonly wanted = new Set<number>();
  /** Per project, this frame: distance of its nearest copy from the centre of the screen, and its largest size. */
  private readonly nearest = new Float32Array(galaxyProjects.length);
  private readonly largest = new Float32Array(galaxyProjects.length);
  private readonly light = new Float32Array(galaxyProjects.length).fill(1);

  private view: View = { level: 1, active: null, activeKey: '', fired: null, touch: false };
  /** The project carrying the readout, and cards still closing. */
  private activeCell: Cell | null = null;
  private readonly opened = new Map<string, number>();
  private candidate: Cell | null = null;
  private candidateSince = 0;
  private outside: number | null = null; // category pointed at from the menu
  private pointer: { x: number; y: number } | null = null;
  private lastTouch = false;
  private pressed: Map<number, { x: number; y: number }> = new Map();
  private pressAt = { x: 0, y: 0 };
  private moved = false;
  private pinchDistance = 0;
  private opening = false;

  private readonly cleanups: (() => void)[] = [];
  private readout: HTMLElement | null = null;
  private readoutWidth = 0;

  constructor(
    private readonly host: HTMLElement,
    private readonly on: Callbacks
  ) {
    this.phone = Math.min(window.innerWidth, window.innerHeight) < 640;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'gx-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: false,
      antialias: false, // every edge is feathered in the shader
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // clips are shown exactly as encoded
    this.renderer.setClearColor(new THREE.Color().setHex(GALAXY.void, THREE.LinearSRGBColorSpace), 1);
    host.prepend(this.canvas);

    const anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.clips = new ClipPool(
      galaxyProjects.map(p => p.id),
      anisotropy
    );
    this.nameArt = buildNames(anisotropy);
    this.buildNeurons();
    this.cards = this.buildCards();
    this.names = this.buildNames();
    this.resize();

    const { focus, focusTarget } = this.rig;
    if (lastPlace) this.rig.flyTo(lastPlace.level, lastPlace.cell);
    // Start on the middle of a block, between two rows.
    else this.rig.flyTo(1, { col: Math.floor(COLS / 2), row: Math.floor(ROWS / 2) - 0.5 });
    Object.assign(focus, focusTarget);
    this.rig.zoom = this.rig.zoomTarget - 0.3; // arrive by drifting in a little
    this.listen();
    this.start();
  }

  /* ── Scene ────────────────────────────────────────────────────────────── */

  private batch(source: THREE.BufferGeometry, material: THREE.ShaderMaterial, capacity: number, order: number): Batch {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = source.index;
    for (const name of Object.keys(source.attributes)) geometry.setAttribute(name, source.attributes[name]);
    const attribute = () => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    const center = attribute();
    const state = attribute();
    geometry.setAttribute('iCenter', center);
    geometry.setAttribute('iState', state);
    geometry.instanceCount = 0;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    this.scene.add(mesh);
    return { mesh, center, state, count: 0 };
  }

  private buildCards() {
    const plane = new THREE.PlaneGeometry(1, 1, 16, 12);
    const { uFocal, uAspect, uTime } = this.shared;
    return galaxyProjects.map((_, i) =>
      this.batch(
        plane,
        new THREE.ShaderMaterial({
          vertexShader: clipVertex,
          fragmentShader: clipFragment,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            uFocal,
            uAspect,
            uTime,
            uMap: { value: this.clips.clips[i].texture },
            uReady: { value: 0 },
            uFringe: { value: GALAXY.lens.fringe },
          },
        }),
        CAPACITY,
        10
      )
    );
  }

  private buildNames() {
    const plane = new THREE.PlaneGeometry(1, 1, 16, 1);
    const { uFocal, uAspect } = this.shared;
    return this.nameArt.names.map(({ texture, half }) =>
      this.batch(
        plane,
        new THREE.ShaderMaterial({
          vertexShader: nameVertex,
          fragmentShader: nameFragment,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            uFocal,
            uAspect,
            uMap: { value: texture },
            uHalf: half,
            uSize: { value: new THREE.Vector2(NAME_SIZE.w, NAME_SIZE.h) },
          },
        }),
        CAPACITY,
        11
      )
    );
  }

  private buildNeurons() {
    const { data, index } = buildNeurons();
    const buffer = new THREE.InterleavedBuffer(data, NEURON_STRIDE);
    const source = new THREE.BufferGeometry();
    source.setIndex(new THREE.BufferAttribute(index, 1));
    source.setAttribute('position', new THREE.InterleavedBufferAttribute(buffer, 2, 0));
    source.setAttribute('aRibbon', new THREE.InterleavedBufferAttribute(buffer, 4, 2));
    source.setAttribute('aSignal', new THREE.InterleavedBufferAttribute(buffer, 4, 6));
    source.setAttribute('aStrength', new THREE.InterleavedBufferAttribute(buffer, 2, 10));
    const s = this.shared;
    const n = GALAXY.neurons;
    const layer = (scale: number, z: number, bright: number, soft: number, edge: number, order: number) => {
      const material = new THREE.ShaderMaterial({
        vertexShader: neuronVertex(s.uFire.value.length),
        fragmentShader: neuronFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uFocal: s.uFocal,
          uAspect: s.uAspect,
          uRight: s.uRight,
          uUp: s.uUp,
          uBack: s.uBack,
          uTime: s.uTime,
          uHeight: s.uHeight,
          uFire: scale > 1 ? { value: new Float32Array(s.uFire.value.length) } : s.uFire, // the back layer stays calm
          uOthers: scale > 1 ? { value: 1 } : s.uOthers,
          uScale: { value: scale },
          uSway: { value: n.sway },
          uBright: { value: bright },
          uSoft: { value: soft },
          uEdge: { value: edge },
          uUncut: { value: scale > 1 ? 1 : 0 },
          uCalm: { value: n.calm },
          uFired: { value: n.fired },
        },
      });
      const batch = this.batch(source, material, BLOCKS, order);
      batch.mesh.geometry.setAttribute('iOffset', batch.center);
      this.neurons.push({ batch, scale, z });
    };
    // Behind everything, large and out of focus: depth without anything to read.
    if (!this.phone) layer(n.deep.scale, n.deep.z, n.deep.brightness, 2.2, 0, 0);
    layer(1, 0, n.line, 1, 0.45, 5);
  }

  private resize() {
    const width = this.host.clientWidth || window.innerWidth;
    const height = this.host.clientHeight || window.innerHeight;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.phone ? GALAXY.dpr.phone : GALAXY.dpr.desktop);
    this.rig.resize(width, height);
    this.applySize();
  }

  private applySize() {
    const { width, height, aspect, focal } = this.rig;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.shared.uHeight.value = height;
    this.shared.uAspect.value = aspect;
    this.shared.uFocal.value = focal;
  }

  /* ── The readout, which follows its project ───────────────────────────── */

  setReadout(el: HTMLElement | null) {
    this.readout = el;
    this.readoutWidth = 0;
    if (el) this.placeReadout();
  }

  private readonly center = new THREE.Vector3();
  private readonly spot: Projected = { x: 0, y: 0, depth: 0, scale: 0 };

  private placeReadout() {
    if (!this.readout || !this.activeCell) return;
    // Follow the picture as the lens draws it: the ends of a line across its lower part, and its bottom edge.
    const c = this.toView(cellX(this.activeCell.col), cellY(this.activeCell.row), 0, this.center);
    const scale = this.rig.zoom < 1.5 ? GALAXY.hover.lift : 1;
    const half = (scale * CLIP_ASPECT) / 2;
    const low = c.y - scale * 0.42;
    const left = this.rig.viewToScreen(c.x - half, low, -c.z, this.spot).x;
    const right = this.rig.viewToScreen(c.x + half, low, -c.z, this.spot).x;
    const bottom = this.rig.viewToScreen(c.x, c.y - scale / 2, -c.z, this.spot).y;
    const w = right - left;
    if (Math.abs(w - this.readoutWidth) > 2) {
      this.readoutWidth = w;
      this.readout.style.width = `${Math.round(w)}px`;
      this.readout.style.setProperty('--gx-size', `${Math.min(16, Math.max(11.5, w / 44)).toFixed(1)}px`);
      this.readout.style.setProperty('--gx-pad', `${Math.round(Math.max(14, w * 0.045))}px`);
    }
    this.readout.style.transform = `translate3d(${left.toFixed(1)}px, ${bottom.toFixed(1)}px, 0) translateY(-100%)`;
  }

  /** A point of the grid, seen from the camera. */
  private toView(x: number, y: number, z: number, out: THREE.Vector3) {
    const { eye, right, up, back } = this.rig;
    const dx = x - eye.x;
    const dy = y - eye.y;
    const dz = z - eye.z;
    return out.set(
      dx * right.x + dy * right.y + dz * right.z,
      dx * up.x + dy * up.y + dz * up.z,
      dx * back.x + dy * back.y + dz * back.z
    );
  }

  /* ── Frame ────────────────────────────────────────────────────────────── */

  private start() {
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const elapsed = now - this.last;
    this.last = now;
    // After a stall, carry on from where things were instead of jumping.
    const dt = Math.min(Math.max(elapsed, 0), 50) / 1000;
    this.time += dt;
    this.adapt(elapsed);

    const { rig, shared } = this;
    rig.step(now, dt);
    shared.uTime.value = this.time;
    shared.uRight.value.copy(rig.right);
    shared.uUp.value.copy(rig.up);
    shared.uBack.value.copy(rig.back);

    this.updateHover(now);
    this.updateLight(dt);
    this.placeCells();
    this.placeNeurons();
    this.updatePlaying(now);
    this.clips.upload(now, i => this.largest[i]);
    this.placeReadout();
    this.renderer.render(this.scene, this.camera);

    if (rig.level !== this.view.level) this.setView({ level: rig.level });
  };

  /** If the machine cannot keep up, draw fewer pixels rather than fewer frames. */
  private adapt(elapsed: number) {
    if (elapsed > 21 && elapsed < 200) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 0.5);
    if (this.slowFrames > 45 && this.pixelRatio > 1) {
      this.pixelRatio = Math.max(1, this.pixelRatio - 0.25);
      this.slowFrames = 0;
      this.applySize();
    }
  }

  /** How bright each project and category is, and how far cards have opened. */
  private updateLight(dt: number) {
    const slow = 1 - Math.exp(-dt * 7);
    const { fired } = this.view;
    const { related, others } = GALAXY.hover;
    const near = Math.max(0, Math.min(1, (this.rig.zoom - 1.4) / 0.4));
    galaxyProjects.forEach((p, i) => {
      let light = fired === null ? 1 : p.category === fired ? (this.activeCell ? related : 1.05) : others;
      light *= 1 - near * 0.62; // close up, the neighbours step back
      this.light[i] += (light - this.light[i]) * slow;
      const { uReady } = this.cards[i].mesh.material.uniforms;
      if (this.clips.clips[i].ready) uReady.value = Math.min(1, uReady.value + dt * 3.5);
    });
    const fire = this.shared.uFire.value;
    for (let c = 0; c < fire.length; c++) fire[c] += ((c === fired ? 1 : 0) - fire[c]) * slow;
    const { uOthers } = this.shared;
    uOthers.value += ((fired === null ? 1 : 0.3) - uOthers.value) * slow;

    const ease = 1 - Math.exp(-dt * GALAXY.hover.open);
    const key = this.activeCell && keyOf(this.activeCell);
    if (key && !this.opened.has(key)) this.opened.set(key, 0);
    for (const [k, v] of this.opened) {
      const next = v + ((k === key ? 1 : 0) - v) * ease;
      if (k !== key && next < 0.004) this.opened.delete(k);
      else this.opened.set(k, next);
    }
  }

  private readonly corner = { x: 0, y: 0, z: 0 };

  /** How far the view reaches from its centre, on a plane at height z. */
  private reach(z: number) {
    const { width, height } = this.rig;
    let x = 0;
    let y = 0;
    for (const [px, py] of [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ]) {
      // prettier-ignore
      const hit = this.rig.planeHit(px, py, this.corner, z);
      x = Math.max(x, Math.abs(hit.x));
      y = Math.max(y, Math.abs(hit.y));
    }
    return { x, y };
  }

  private put(batch: Batch, x: number, y: number, z: number, a: number, b: number, c: number) {
    if (batch.count * 3 >= batch.center.array.length) return;
    batch.center.setXYZ(batch.count, x, y, z);
    batch.state.setXYZ(batch.count, a, b, c);
    batch.count++;
  }

  private flush(batch: Batch) {
    batch.mesh.geometry.instanceCount = batch.count;
    batch.mesh.visible = batch.count > 0;
    batch.center.needsUpdate = true;
    batch.state.needsUpdate = true;
  }

  /** Fill the screen with whatever cells the view covers, however far it has travelled. */
  private placeCells() {
    const { rig, cards, names } = this;
    for (const b of cards) b.count = 0;
    for (const b of names) b.count = 0;
    this.nearest.fill(Infinity);
    this.largest.fill(0);
    const { x: rx, y: ry } = this.reach(0);
    const { focus, width, height } = rig;
    const fire = this.shared.uFire.value;
    const c0 = Math.floor((focus.x - rx) / CELL_W);
    const c1 = Math.ceil((focus.x + rx) / CELL_W);
    const r0 = Math.floor((-focus.y - ry) / CELL_H);
    const r1 = Math.ceil((-focus.y + ry) / CELL_H);
    // Names stay readable when zoomed out: a little larger than life there.
    const nameScale = 1 + 0.12 * Math.max(0, Math.min(1, 1 - rig.zoom));
    const cell = { col: 0, row: 0 };
    for (let row = r0; row <= r1; row++)
      for (let col = c0; col <= c1; col++) {
        cell.col = col;
        cell.row = row;
        const content = contentAt(cell);
        if (content.kind === 'empty') continue;
        const v = this.toView(cellX(col), cellY(row), 0, this.center);
        const s = rig.viewToScreen(v.x, v.y, -v.z, this.spot);
        const r = s.scale * 0.95;
        if (s.x < -r || s.x > width + r || s.y < -r || s.y > height + r) continue;
        const i = content.index;
        if (content.kind === 'category') {
          const y = cellY(row) + NAME_Y;
          const n = this.toView(cellX(col), y, 0, this.center);
          const dim = this.view.fired === null ? 1 : 0.4 + 0.6 * fire[i];
          this.put(names[i], n.x, n.y, n.z, fire[i], dim * (1 - Math.max(0, rig.zoom - 1) * 0.5), nameScale);
          continue;
        }
        this.nearest[i] = Math.min(this.nearest[i], Math.hypot(s.x - width / 2, s.y - height / 2));
        this.largest[i] = Math.max(this.largest[i], s.scale);
        const open = this.opened.get(keyOf(cell)) ?? 0;
        const light = this.light[i] + (VOID.hover.liftBrightness - this.light[i]) * open;
        const lift = 1 + (GALAXY.hover.lift - 1) * open * Math.max(0, Math.min(1, 2 - rig.zoom * 1.0));
        this.put(cards[i], v.x, v.y, v.z, open, light, lift);
      }
    for (const b of cards) this.flush(b);
    for (const b of names) this.flush(b);
  }

  private placeNeurons() {
    const { focus, eye } = this.rig;
    const w = COLS * CELL_W;
    const h = ROWS * CELL_H;
    for (const { batch, scale, z } of this.neurons) {
      batch.count = 0;
      const { x: rx, y: ry } = this.reach(z);
      // Branches reach a cell or two outside their block.
      const px = rx / scale + CELL_W * 2;
      const py = ry / scale + CELL_H * 2;
      const fx = focus.x / scale;
      const fy = focus.y / scale;
      for (let j = Math.floor((-fy - py) / h) - 1; j <= Math.ceil((-fy + py) / h); j++) {
        const top = -j * h;
        if (top + CELL_H < fy - py || top - h > fy + py) continue;
        const shift = j * SHIFT * CELL_W;
        for (let i = Math.floor((fx - px - shift) / w) - 1; i <= Math.ceil((fx + px - shift) / w); i++) {
          const left = shift + i * w;
          if (left + w < fx - px || left - CELL_W > fx + px) continue;
          this.put(batch, left * scale - eye.x, top * scale - eye.y, z - eye.z, 0, 0, 0);
        }
      }
      this.flush(batch);
    }
  }

  private updatePlaying(now: number) {
    if (now - this.playedAt < 160) return;
    this.playedAt = now;
    const limit = this.phone ? GALAXY.clips.phone : GALAXY.clips.desktop;
    const near = [...this.nearest.keys()]
      .filter(i => this.nearest[i] < Infinity)
      .sort((a, b) => this.nearest[a] - this.nearest[b])
      .slice(0, limit);
    this.wanted.clear();
    for (const i of near) this.wanted.add(i);
    this.clips.play(this.wanted);
  }

  /* ── What is under the pointer ────────────────────────────────────────── */

  private updateHover(now: number) {
    const { rig } = this;
    const still = rig.speed < 0.3;
    let active: Cell | null = null;
    let fired: number | null = this.outside;

    if (rig.level === 2) {
      // Close up, the project you are at always carries its information.
      const { centre } = rig;
      if (!this.moved && still && Math.abs(rig.zoom - 2) < 0.2 && contentAt(centre).kind === 'project') active = centre;
      const under = this.pointer && rig.cellAt(this.pointer.x, this.pointer.y);
      this.setCursor(under && under.onPicture && contentAt(under.cell).kind === 'project' ? 'pointer' : 'grab');
    } else {
      const under = this.pointer && !this.pressed.size && still ? rig.cellAt(this.pointer.x, this.pointer.y) : null;
      const content = under && contentAt(under.cell);
      const cell = under && content?.kind !== 'empty' && (under.onPicture || content?.kind === 'category') ? under.cell : null; // prettier-ignore
      if (!same(cell, this.candidate)) {
        this.candidate = cell;
        this.candidateSince = now;
      }
      this.setCursor(cell ? 'pointer' : 'grab');
      if (cell && content && content.kind !== 'empty') {
        const rested = now - this.candidateSince >= GALAXY.hover.restMs;
        if (!rested) {
          active = this.activeCell && same(cell, this.activeCell) ? this.activeCell : null;
          fired ??= this.view.fired;
        } else if (content.kind === 'category') fired ??= content.index;
        else {
          fired ??= galaxyProjects[content.index].category;
          // Too small to read on when zoomed out: there, pointing only lights up the category.
          if (rig.unit * CLIP_ASPECT > 215) active = cell;
        }
      }
    }

    const changed = !same(active, this.activeCell);
    if (!changed && fired === this.view.fired) return;
    this.activeCell = active;
    const content = active && contentAt(active);
    this.setView({
      active: content?.kind === 'project' ? content.index : null,
      activeKey: active ? keyOf(active) : '',
      fired,
    });
  }

  private cursor = '';
  private setCursor(cursor: string) {
    const next = this.moved ? 'grabbing' : cursor;
    if (next === this.cursor) return;
    this.cursor = next;
    this.host.style.cursor = next;
  }

  private setView(change: Partial<View>) {
    this.view = { ...this.view, ...change, touch: this.lastTouch };
    this.on.onView(this.view);
  }

  /* ── Input ────────────────────────────────────────────────────────────── */

  private listen() {
    const { host } = this;
    const add = <E extends Event>(
      target: EventTarget,
      type: string,
      fn: (e: E) => void,
      options?: AddEventListenerOptions
    ) => {
      target.addEventListener(type, fn as EventListener, options);
      this.cleanups.push(() => target.removeEventListener(type, fn as EventListener, options));
    };

    add<PointerEvent>(host, 'pointerdown', e => {
      if (e.button !== 0 || (e.target as Element).closest('[data-gx-ui]')) return;
      this.lastTouch = e.pointerType === 'touch';
      this.pressed.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pressed.size === 1) {
        this.pressAt = { x: e.clientX, y: e.clientY };
        this.moved = false;
        this.rig.dragStart(e.clientX, e.clientY);
      } else if (this.pressed.size === 2) {
        this.moved = true;
        const [a, b] = [...this.pressed.values()];
        this.pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
        this.rig.pinchStart((a.x + b.x) / 2, (a.y + b.y) / 2);
      }
    });

    // Moves only record where the pointer is; the next frame reads it once.
    add<PointerEvent>(window, 'pointermove', e => {
      this.pointer = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY };
      if (e.pointerType !== 'touch')
        this.rig.lean((e.clientX / this.rig.width) * 2 - 1, (e.clientY / this.rig.height) * 2 - 1);
      const p = this.pressed.get(e.pointerId);
      if (!p) return;
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.pressed.size === 2) {
        const [a, b] = [...this.pressed.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.rig.pinch(Math.log2(d / (this.pinchDistance || d)) * 1.1, (a.x + b.x) / 2, (a.y + b.y) / 2, performance.now()); // prettier-ignore
        this.pinchDistance = d;
        this.on.onTravel();
        return;
      }
      if (!this.moved && Math.hypot(p.x - this.pressAt.x, p.y - this.pressAt.y) > GALAXY.move.threshold) {
        this.moved = true;
        this.on.onTravel();
      }
      if (this.moved) this.rig.dragMove(p.x, p.y);
    });

    const release = (e: PointerEvent, cancelled: boolean) => {
      if (!this.pressed.delete(e.pointerId)) return;
      if (this.pressed.size === 1) {
        // One finger left after a pinch: carry on as a drag.
        this.rig.pinchEnd();
        this.pressed.clear();
        this.moved = false;
        return;
      }
      if (this.moved || cancelled) this.rig.dragEnd(performance.now());
      else this.press(e.clientX, e.clientY);
      this.moved = false;
    };
    add<PointerEvent>(window, 'pointerup', e => release(e, false));
    add<PointerEvent>(window, 'pointercancel', e => release(e, true));
    add<PointerEvent>(document.documentElement, 'pointerleave', () => {
      this.pointer = null;
      this.rig.lean(0, 0);
    });

    add<WheelEvent>(
      host,
      'wheel',
      e => {
        if ((e.target as Element).closest('[data-gx-scroll]')) return;
        e.preventDefault();
        this.lastTouch = false;
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.rig.height : 1;
        const now = performance.now();
        // Two fingers scroll the grid in any direction. Browsers report a trackpad pinch as ctrl + wheel, negative when
        // spreading; holding Ctrl or Cmd does the same with a mouse wheel.
        if (e.ctrlKey || e.metaKey) {
          const amount = Math.max(-60, Math.min(60, e.deltaY * unit));
          this.rig.zoomBy(-amount * GALAXY.move.pinch, e.clientX, e.clientY, now);
        } else this.rig.scroll(e.deltaX * unit, e.deltaY * unit, now);
        this.on.onTravel();
      },
      { passive: false }
    );
    // Safari reports trackpad pinches as its own gesture events.
    type Gesture = Event & { scale: number; clientX: number; clientY: number };
    let scale = 1;
    add<Gesture>(host, 'gesturestart', e => {
      e.preventDefault();
      scale = 1;
    });
    add<Gesture>(host, 'gesturechange', e => {
      e.preventDefault();
      if (this.pressed.size) return;
      this.rig.zoomBy(Math.log2(e.scale / scale) * 1.1, e.clientX, e.clientY, performance.now());
      scale = e.scale;
      this.on.onTravel();
    });
    add(host, 'gestureend', e => e.preventDefault());

    add<KeyboardEvent>(window, 'keydown', e => {
      if (e.key === 'Escape') this.out();
      // Arrow keys step through the grid, unless they belong to something else on the page.
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!step || e.altKey || e.ctrlKey || e.metaKey || document.activeElement?.closest('[data-gx-scroll]')) return;
      e.preventDefault();
      this.rig.nudge(step[0], step[1]);
      this.on.onTravel();
    });
    add(document, 'visibilitychange', () => {
      if (document.hidden) {
        this.stop();
        this.wanted.clear();
        this.clips.play(this.wanted);
      } else this.start();
    });
    add(this.canvas, 'webglcontextlost', e => {
      e.preventDefault();
      this.on.onFail();
    });
    const observer = new ResizeObserver(() => this.resize());
    observer.observe(host);
    this.cleanups.push(() => observer.disconnect());
  }

  /** A click or tap that was not a drag. */
  private press(x: number, y: number) {
    const { rig } = this;
    const { cell, onPicture } = rig.cellAt(x, y);
    const content = contentAt(cell);
    this.on.onTravel();
    if (content.kind === 'category') return rig.flyTo(1, cell);
    if (content.kind === 'empty' || !onPicture) {
      rig.dragEnd(performance.now());
      return;
    }
    // Zoomed out, a click brings that part of the grid to reading distance.
    if (rig.zoom < 0.6) return rig.flyTo(1, cell);
    // A finger cannot hover, so its first tap goes to the project (which shows its information) and the second opens it.
    if (rig.level === 2 ? same(cell, rig.centre) : !this.lastTouch) this.open(cell, content.index);
    else rig.flyTo(2, cell);
  }

  /** Move in on a project and hand over to its page. */
  private open(cell: Cell, index: number) {
    if (this.opening) return;
    this.opening = true;
    lastPlace = { level: this.rig.level, cell };
    this.rig.flyTo(2, cell);
    this.on.onOpen(galaxyProjects[index].id);
  }

  /* ── For the controls around the canvas ───────────────────────────────── */

  /** Light up a category without going there (pointing at its name in the menu). */
  fire(category: number | null) {
    this.outside = category;
  }

  toCategory(category: number) {
    const { focus } = this.rig;
    this.rig.flyTo(1, nearestCell('category', category, focus.x, focus.y));
  }

  toProject(index: number) {
    this.lastTouch = false;
    const { focus } = this.rig;
    this.rig.flyTo(2, nearestCell('project', index, focus.x, focus.y));
  }

  in() {
    const { rig } = this;
    if (rig.level === 0) rig.flyTo(1);
    else if (rig.level === 1) rig.flyTo(2, rig.nearestProject());
  }

  out() {
    const { rig } = this;
    if (rig.level > 0) rig.flyTo((rig.level - 1) as Level);
  }

  /** Numbers for the measuring script. */
  stats() {
    return {
      uploads: this.clips.uploads,
      pixelRatio: this.pixelRatio,
      zoom: this.rig.zoom,
      cards: this.cards.reduce((n, b) => n + b.count, 0),
      names: this.names.reduce((n, b) => n + b.count, 0),
      blocks: this.neurons.map(n => n.batch.count),
    };
  }

  dispose() {
    this.stop();
    for (const fn of this.cleanups) fn();
    this.clips.dispose();
    this.nameArt.dispose();
    for (const { mesh } of [...this.cards, ...this.names, ...this.neurons.map(n => n.batch)]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
    this.host.style.cursor = '';
  }
}
