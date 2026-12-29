import * as THREE from 'three';
import { hash01, VOID } from '@/components/playground/void-config';
import { DRAFT_CATEGORIES, galaxyProjects } from './categories';
import { ClipPool } from './clips';
import { GALAXY } from './config';
import { CELL_H, CELL_W, cellX, cellY, CLIP_ASPECT, COLS, contentAt, nearestCell, ROWS, type Cell } from './layout';
import { buildNames } from './names';
import { Rig, type Level, type Projected } from './rig';
import { clipFragment, clipVertex, nameFragment, nameVertex } from './shaders';

export type View = {
  level: Level;
  /** Index of the project the readout is on, or null, and which copy of it. */
  active: number | null;
  activeKey: string;
  /** Index of the category standing out, or null. */
  category: number | null;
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

type Item = {
  col: number;
  row: number;
  kind: 'project' | 'category';
  index: number;
  x: number;
  y: number;
  z: number;
  push: number;
  scale: number;
  sx: number;
  sy: number;
  size: number;
};

const CAPACITY = 40; // copies of one project (or name) on screen at once

/** The last project opened, so coming back from its page returns you to where you left. */
let lastPlace: { level: Level; cell: Cell } | null = null;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => clamp01(v) ** 2 * (3 - 2 * clamp01(v));
const keyOf = (cell: Cell) => `${cell.col}:${cell.row}`;
const same = (a: Cell | null, b: Cell | null) => a === b || (!!a && !!b && a.col === b.col && a.row === b.row);

/**
 * Notches turned, if a scroll comes from a wheel with steps; 0 for a trackpad. Browsers do not say which it is, but
 * wheels report wheelDelta in steps of 120, and trackpads as exactly -3 times delta. When in doubt it is a trackpad, so
 * scrolling never zooms by surprise.
 */
function notches(e: WheelEvent) {
  if (e.deltaMode === 1) return e.deltaY / 3;
  const { wheelDeltaY } = e as WheelEvent & { wheelDeltaY?: number };
  if (!wheelDeltaY || !e.deltaY || e.deltaX || wheelDeltaY % 120) return 0;
  return Math.abs(wheelDeltaY + 3 * e.deltaY) > 1 ? -wheelDeltaY / 120 : 0;
}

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
  private readonly phone: boolean;
  private pixelRatio = 1;
  private slowFrames = 0;

  private readonly shared = {
    uFocal: { value: 1 },
    uAspect: { value: 1 },
    uTime: { value: 0 },
  };
  private readonly still = { value: new THREE.Vector3() };
  private readonly turning = { value: new THREE.Vector3() };
  /** What was drawn this frame and where, nearest first: what the pointer can touch. */
  private drawn: Item[] = [];
  /** Per category, 1 when it stands in front, 0 when it stands back. */
  private readonly front = new Float32Array(DRAFT_CATEGORIES.length).fill(1);

  private raf = 0;
  private last = 0;
  private time = 0;
  private playedAt = 0;
  private readonly wanted = new Set<number>();
  /** Per project, this frame: distance of its nearest copy from the centre of the screen, and its largest size. */
  private readonly nearest = new Float32Array(galaxyProjects.length);
  private readonly largest = new Float32Array(galaxyProjects.length);
  private readonly light = new Float32Array(galaxyProjects.length).fill(1);

  private view: View = { level: 0, active: null, activeKey: '', category: null, touch: false };
  /** The project carrying the readout, and cards still closing. */
  private activeCell: Cell | null = null;
  private readonly opened = new Map<string, number>();
  private candidate: Cell | null = null;
  private candidateSince = 0;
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
    this.cards = this.buildCards();
    this.names = this.buildNames();
    this.resize();

    const { focus, focusTarget } = this.rig;
    if (lastPlace) this.rig.flyTo(lastPlace.level, lastPlace.cell);
    // Start far out, on the middle of a block.
    else {
      focusTarget.x = cellX((COLS - 1) / 2);
      focusTarget.y = cellY((ROWS - 1) / 2);
    }
    Object.assign(focus, focusTarget);
    this.rig.zoom = this.rig.zoomTarget + 0.3; // arrive by drifting back a little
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
            uPhase: { value: i },
            uTurn: this.still,
            uMap: { value: this.clips.clips[i].texture },
            uReady: { value: 0 },
            uKey: { value: GALAXY.clips.key[galaxyProjects[i].id] ?? 0 },
            uFringe: { value: GALAXY.lens.fringe },
          },
        }),
        CAPACITY,
        10
      )
    );
  }

  private buildNames() {
    const plane = new THREE.PlaneGeometry(1, 1, 16, 8);
    const { uFocal, uAspect } = this.shared;
    return this.nameArt.textures.map(texture =>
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
            uSize: { value: new THREE.Vector2(CLIP_ASPECT, 1) },
          },
        }),
        CAPACITY,
        11
      )
    );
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
    // Just under the artwork, starting at its left, wherever the lens puts it.
    const c = this.toView(cellX(this.activeCell.col), cellY(this.activeCell.row), 0, this.center);
    const half = CLIP_ASPECT * 0.42;
    const low = c.y - 0.485;
    const left = this.rig.viewToScreen(c.x - half, low, -c.z, this.spot).x;
    const right = this.rig.viewToScreen(c.x + half, low, -c.z, this.spot).x;
    const top = this.rig.viewToScreen(c.x, low, -c.z, this.spot).y;
    const w = right - left;
    if (Math.abs(w - this.readoutWidth) > 2) {
      this.readoutWidth = w;
      this.readout.style.width = `${Math.round(w)}px`;
      this.readout.style.setProperty('--gx-size', `${Math.min(15, Math.max(11.5, w / 38)).toFixed(1)}px`);
    }
    this.readout.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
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

    this.updateLight(dt);
    this.placeCells();
    this.updateHover(now);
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

  /** How bright each project is, which category stands in front, and how far a pointed-at project has lifted. */
  private updateLight(dt: number) {
    const slow = 1 - Math.exp(-dt * 6);
    const { category } = this.view;
    const { related, others } = GALAXY.hover;
    // Close up, distance does the dimming instead.
    const near = smooth(this.rig.zoom - 1);
    galaxyProjects.forEach((p, i) => {
      const light = category === null ? 1 : p.category === category ? (this.activeCell ? related : 1) : others;
      this.light[i] += (light + (1 - light) * near - this.light[i]) * slow;
      const { uReady } = this.cards[i].mesh.material.uniforms;
      if (this.clips.clips[i].ready) uReady.value = Math.min(1, uReady.value + dt * 3.5);
    });
    for (let c = 0; c < this.front.length; c++)
      this.front[c] += ((category === null || c === category ? 1 : 0) - this.front[c]) * slow;
    const { tilt, follow } = GALAXY.space;
    this.turning.value.set(this.rig.leanX * follow * near, this.rig.leanY * follow * near, tilt * near);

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

  /**
   * Fill the screen with whatever cells the view covers, however far it has travelled. Close up the grid lets go: the
   * project you are at stays, and the rest drift back into the void, each ring much further than the one before.
   */
  private placeCells() {
    const { rig, cards, names } = this;
    const { near, grow, spread, scatter, fade, recess } = GALAXY.space;
    for (const b of cards) b.count = 0;
    for (const b of names) b.count = 0;
    this.nearest.fill(Infinity);
    this.largest.fill(0);
    const { focus, width, height, distance, zoom } = rig;
    const inside = clamp01(zoom);
    const loose = smooth((zoom - 1.1) / 0.85);
    const fx = focus.x;
    const fy = focus.y + GALAXY.size.raise * loose;
    let { x: rx, y: ry } = this.reach(-recess * inside);
    rx = Math.max(rx, loose && CELL_W * 4.5);
    ry = Math.max(ry, loose && CELL_H * 4.5);
    const c0 = Math.floor((fx - rx) / CELL_W);
    const c1 = Math.ceil((fx + rx) / CELL_W);
    const r0 = Math.floor((-fy - ry) / CELL_H);
    const r1 = Math.ceil((-fy + ry) / CELL_H);
    const nameScale = 1 + (GALAXY.names.inside - 1) * inside;
    const items: Item[] = [];
    for (let row = r0; row <= r1; row++)
      for (let col = c0; col <= c1; col++) {
        const content = contentAt({ col, row });
        if (content.kind === 'empty') continue;
        const isName = content.kind === 'category';
        if (isName && loose === 1) continue;
        const dx = cellX(col) - fx;
        const dy = cellY(row) - fy;
        let away = 0;
        if (loose) {
          const d = Math.hypot(dx / CELL_W, dy / CELL_H);
          away =
            loose * smooth((d - 0.3) / 0.6) * near * grow ** Math.max(0, d - 1) * (0.75 + 0.6 * hash01(17, col, row));
        }
        const k = (1 + away / distance) ** spread;
        const category = isName ? content.index : galaxyProjects[content.index].category;
        const push = away + recess * (1 - this.front[category]) * inside * (1 - loose);
        // The further back, the more room to stray: the offset looks the same size at any distance.
        const stray = away * scatter;
        const ox = stray * (hash01(18, col, row) - 0.5);
        const oy = stray * (hash01(19, col, row) - 0.5) * 1.4;
        const v = this.toView(fx + dx * k + ox, fy + dy * k + oy, -push, this.center);
        const s = rig.viewToScreen(v.x, v.y, -v.z, this.spot);
        const r = s.scale * 0.95;
        if (s.x < -r || s.x > width + r || s.y < -r || s.y > height + r) continue;
        items.push({ col, row, kind: content.kind, index: content.index, x: v.x, y: v.y, z: v.z, push, scale: s.scale, sx: s.x, sy: s.y, size: 1 }); // prettier-ignore
      }
    // Far ones first, so nearer ones cover them.
    items.sort((a, b) => a.z - b.z);
    items.forEach((it, order) => {
      const { index: i } = it;
      if (it.kind === 'category') {
        const front = this.front[i];
        const alpha = (0.35 + 0.65 * front) * (1 - 0.12 * inside) * (1 - loose);
        this.put(names[i], it.x, it.y, it.z, 0, alpha, nameScale);
        names[i].mesh.renderOrder = order;
        return;
      }
      this.nearest[i] = Math.min(this.nearest[i], Math.hypot(it.sx - width / 2, it.sy - height / 2));
      this.largest[i] = Math.max(this.largest[i], it.scale);
      const open = this.opened.get(keyOf(it)) ?? 0;
      const light = this.light[i] + (VOID.hover.liftBrightness - this.light[i]) * open;
      const lift = 1 + (GALAXY.hover.lift - 1) * open * clamp01(2 - zoom);
      this.put(cards[i], it.x, it.y, it.z, Math.min(1.5, it.push * 0.25), light / (1 + it.push / fade), lift);
      cards[i].mesh.renderOrder = order;
      // Only the project you are at turns.
      cards[i].mesh.material.uniforms.uTurn = loose && it.push < near * 0.5 ? this.turning : this.still;
    });
    this.drawn = items.reverse();
    for (const b of cards) this.flush(b);
    for (const b of names) this.flush(b);
  }

  /** The project or name under a screen point, nearest first. */
  private hit(x: number, y: number): Item | null {
    return (
      this.drawn.find(it => Math.abs(it.sx - x) < (it.scale * CLIP_ASPECT) / 2 && Math.abs(it.sy - y) < it.scale / 2) ??
      null
    );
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
    // Inside a category, that one stands out; zoomed out, whichever is pointed at.
    let category = rig.level > 0 ? rig.category : null;
    const under = this.pointer && !this.pressed.size && still ? this.hit(this.pointer.x, this.pointer.y) : null;
    this.setCursor(under ? 'pointer' : 'grab');

    if (rig.level === 2) {
      // Close up, the project you are at always carries its information.
      const { centre } = rig;
      if (!this.moved && still && rig.zoom > 1.85 && contentAt(centre).kind === 'project') active = centre;
    } else {
      if (!same(under, this.candidate)) {
        this.candidate = under && { col: under.col, row: under.row };
        this.candidateSince = now;
      }
      const rested = now - this.candidateSince >= GALAXY.hover.restMs;
      if (under && !rested) {
        active = same(this.candidate, this.activeCell) ? this.activeCell : null;
        category = this.view.category;
      } else if (under) {
        category = under.kind === 'category' ? under.index : galaxyProjects[under.index].category;
        // Too small to read on when zoomed out: there, pointing only brings the category forward.
        if (under.kind === 'project' && rig.level === 1 && rig.zoom > 0.8) active = this.candidate;
      }
    }

    if (same(active, this.activeCell) && category === this.view.category) return;
    this.activeCell = active;
    const content = active && contentAt(active);
    this.setView({
      active: content?.kind === 'project' ? content.index : null,
      activeKey: active ? keyOf(active) : '',
      category,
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
        // Two fingers on a trackpad move the grid. A trackpad pinch, which browsers report as ctrl + wheel, zooms, and
        // so does a mouse wheel.
        const wheel = notches(e);
        if (wheel) this.rig.zoomBy(-Math.max(-2, Math.min(2, wheel)) * GALAXY.move.wheel, e.clientX, e.clientY, now);
        else if (e.ctrlKey || e.metaKey) {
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
    this.on.onTravel();
    const under = this.hit(x, y);
    if (!under) {
      rig.dragEnd(performance.now());
      return;
    }
    const cell = { col: under.col, row: under.row };
    // From far out, a click goes into that category.
    if (under.kind === 'category' || rig.level === 0) return rig.flyTo(1, cell);
    // A finger cannot point, so its first tap goes to the project (which shows its information) and the second opens it.
    if (rig.level === 2 ? same(cell, rig.centre) : !this.lastTouch) this.open(cell, under.index);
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

  toProject(index: number) {
    this.lastTouch = false;
    const { focus } = this.rig;
    this.rig.flyTo(2, nearestCell('project', index, focus.x, focus.y));
  }

  in() {
    const { rig } = this;
    if (rig.level < 2) rig.flyTo((rig.level + 1) as Level);
  }

  toLevel(level: Level) {
    this.rig.flyTo(level);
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
    };
  }

  dispose() {
    this.stop();
    for (const fn of this.cleanups) fn();
    this.clips.dispose();
    this.nameArt.dispose();
    for (const { mesh } of [...this.cards, ...this.names]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
    this.host.style.cursor = '';
  }
}
