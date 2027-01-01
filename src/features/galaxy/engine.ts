import * as THREE from 'three';
import { hash01, VOID } from '@/components/playground/void-config';
import { ClipPool } from './clips';
import { GALAXY } from './config';
import { isHomeHeld, whenIdle } from './rest';
import { CELL_H, CELL_W, cellX, cellY, CLIP_ASPECT, nearestCopy, projectAt, type Cell } from './layout';
import { galaxyProjects } from './projects';
import { Rig, type Level, type Place, type Projected } from './rig';
import { clipFragment, clipVertex } from './shaders';

export type View = {
  level: Level;
  /** Index of the project the readout is on, or null, and which copy of it. */
  active: number | null;
  activeKey: string;
  touch: boolean;
};

type Callbacks = {
  onView: (view: View) => void;
  onOpen: (projectId: number) => void;
  onTravel: () => void;
  /** The browser took the 3D drawing away. */
  onLost: () => void;
};

/** Many copies of one card, drawn in one go. */
type Batch = {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  center: THREE.InstancedBufferAttribute;
  state: THREE.InstancedBufferAttribute;
  count: number;
};

/** A project drawn this frame. */
type Item = {
  col: number;
  row: number;
  index: number;
  x: number;
  y: number;
  z: number;
  push: number;
  scale: number;
  sx: number;
  sy: number;
};

const CAPACITY = 40; // copies of one project on screen at once

/** Where the view was before a project was opened, or before the drawing was lost: where it is when you come back. */
let lastPlace: Place | null = null;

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
  private readonly phone: boolean;
  private pixelRatio = 1;
  private slowFrames = 0;

  private readonly shared = {
    uPixel: { value: 1 },
    uFocal: { value: 1 },
    uAspect: { value: 1 },
    uTime: { value: 0 },
  };
  private readonly turning = { value: new THREE.Vector3() };
  /** What was drawn this frame and where, nearest first: what the pointer can touch. */
  private drawn: Item[] = [];
  /** Brightness of everything not pointed at. */
  private others = 1;
  /** When each project may come on, in engine time. Infinity until wake(). */
  private readonly wakeAt = new Float32Array(galaxyProjects.length).fill(Infinity);

  private raf = 0;
  private last = 0;
  private time = 0;
  private playedAt = 0;
  private readonly wanted = new Set<number>();
  /** Per project, this frame: distance of its nearest copy from the centre of the screen. */
  private readonly nearest = new Float32Array(galaxyProjects.length);

  private view: View = { level: 0, active: null, activeKey: '', touch: false };
  /** The project carrying the readout, the one pointed at, and how far each has come forward. */
  private activeCell: Cell | null = null;
  private readonly opened = new Map<string, number>();
  private pointed: Cell | null = null;
  private candidate: Cell | null = null;
  private candidateSince = 0;
  private pointer: { x: number; y: number } | null = null;
  private lastTouch = false;
  private pressed: Map<number, { x: number; y: number }> = new Map();
  private pressAt = { x: 0, y: 0 };
  private moved = false;
  private pinchDistance = 0;
  /** A project was opened: the view flies toward it while its page comes in, and is put back once it is covered. */
  private opening = false;
  private front = true;
  private calm = false;
  private paused = false;
  private disposed = false;
  /** The next frame is drawn in any case. */
  private due = true;
  /** The pointer is on the home itself, not on a window over it. */
  private near = false;
  private usedAt = 0;
  /** How fast its own time runs: it gets going again gently after it was held. */
  private pace = 1;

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
      anisotropy,
      texture => this.warm(texture)
    );
    this.cards = this.buildCards();
    this.resize();

    const { focus, focusTarget } = this.rig;
    if (lastPlace) this.rig.returnTo(lastPlace, true);
    // Start between projects, so whole ones fill the screen.
    else {
      focusTarget.x = this.phone ? 0 : CELL_W / 2;
      focusTarget.y = CELL_H / 2;
    }
    Object.assign(focus, focusTarget);
    this.rig.zoom = this.rig.zoomTarget + 0.25; // arrive by drifting back a little
    this.listen();
    this.start();
  }

  /* ── Scene ────────────────────────────────────────────────────────────── */

  private batch(source: THREE.BufferGeometry, material: THREE.ShaderMaterial, capacity: number, order: number): Batch {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = source.index;
    for (const name of Object.keys(source.attributes)) geometry.setAttribute(name, source.attributes[name]);
    const attribute = (size: number) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    const center = attribute(3);
    const state = attribute(4);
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
    const { uFocal, uAspect, uTime, uPixel } = this.shared;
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
            uTurn: this.turning,
            uMap: { value: this.clips.clips[i].texture },
            uReady: { value: 0 },
            uKey: { value: GALAXY.clips.key[galaxyProjects[i].id] ?? 0 },
            uPixel,
            uFringe: { value: GALAXY.lens.fringe },
          },
        }),
        CAPACITY,
        10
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
    this.due = true; // that empties it
    this.shared.uPixel.value = this.pixelRatio;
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
    if (this.raf || this.paused || document.hidden) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** A page covers the drawing: no frames and no videos until it is uncovered again. */
  setPaused(paused: boolean) {
    if (paused === this.paused) return;
    this.paused = paused;
    this.usedAt = performance.now();
    if (paused) {
      this.stop();
      this.stopVideos();
      this.comeBack(true);
      return;
    }
    // Before it is seen: its size may have changed, which empties it.
    this.due = true;
    this.start();
    if (this.raf) {
      this.stop();
      this.frame(performance.now());
    }
  }

  /** Whether it is the home's turn, or a page is in front. */
  setFront(front: boolean) {
    if (front === this.front) return;
    this.front = front;
    if (front) return this.comeBack(false); // the page did not get as far as covering it
    this.pointer = null;
    this.pressed.clear();
    this.moved = false;
    this.rig.lean(0, 0);
  }

  /** Beside a window: it neither leans with the pointer nor dims around what is pointed at. That would be all of the background. */
  setCalm(calm: boolean) {
    this.calm = calm;
    this.near = false;
    if (calm) this.rig.lean(0, 0);
  }

  private comeBack(atOnce: boolean) {
    if (!this.opening) return;
    this.opening = false;
    if (lastPlace) this.rig.returnTo(lastPlace, atOnce);
  }

  /** Started behind a page: its pictures are handed to the graphics chip one by one, so it is there at once when it is seen. */
  private warm(texture: THREE.Texture) {
    if (!this.paused) return;
    const cancel = whenIdle(() => {
      if (this.disposed || !this.paused) return;
      this.renderer.initTexture(texture);
      if (!this.clips.clips.every(c => c.ready) || this.drawn.length) return;
      this.playedAt = performance.now(); // no videos yet
      this.due = true;
      this.frame(this.playedAt);
      this.stop();
    });
    this.cleanups.push(cancel);
  }

  private stopVideos() {
    this.wanted.clear();
    this.clips.play(this.wanted);
  }

  private readonly frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    if (isHomeHeld(now) && !this.due && !this.pressed.size) {
      this.last = now;
      this.pace = 0;
      return;
    }
    const { beside, idle, idleAfterMs } = GALAXY.pace;
    const perSecond = this.calm && !this.near ? beside : now - this.usedAt > idleAfterMs ? idle : Infinity;
    const elapsed = now - this.last;
    if (elapsed < 1000 / perSecond - 3 && !this.due) return;
    this.last = now;
    this.due = false;
    // After a stall, carry on from where things were instead of jumping.
    const dt = Math.min(Math.max(this.even(elapsed), 0), 50) / 1000;
    this.pace += (1 - this.pace) * (1 - Math.exp(-dt * 5));
    this.time += dt * this.pace;
    if (perSecond === Infinity) this.adapt(elapsed);

    const { rig, shared } = this;
    rig.step(now, dt);
    shared.uTime.value = this.time;

    this.updateLight(dt);
    this.placeCells();
    this.updateHover(now);
    this.updatePlaying(now);
    const corner = Math.hypot(rig.width, rig.height) / 2;
    this.clips.upload(now, rig.speed > 0.15, this.renderer, i => this.nearest[i] / corner);
    this.placeReadout();
    this.renderer.render(this.scene, this.camera);

    if (rig.level !== this.view.level) this.setView({ level: rig.level });
  };

  private period = 1000 / 60;

  /** Frames are shown at a steady beat, but Safari rounds their times to 1 ms. Move by the beat, not the rounding. */
  private even(elapsed: number) {
    if (elapsed > 4 && elapsed < 24) this.period += (elapsed - this.period) * 0.05;
    const beats = Math.max(1, Math.round(elapsed / this.period));
    return Math.abs(elapsed - beats * this.period) < 3 ? beats * this.period : elapsed;
  }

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

  /** How far each pointed-at project has come forward, how dim the rest are, and which way things turn. */
  private updateLight(dt: number) {
    const { hover, space } = GALAXY;
    const ease = 1 - Math.exp(-dt * hover.rate);
    const near = smooth(this.rig.zoom);
    galaxyProjects.forEach((_, i) => {
      const { uReady } = this.cards[i].mesh.material.uniforms;
      if (this.clips.clips[i].ready && this.time >= this.wakeAt[i]) uReady.value = Math.min(1, uReady.value + dt * 3.5);
    });

    const key = this.pointed && keyOf(this.pointed);
    if (key && !this.opened.has(key)) this.opened.set(key, 0);
    for (const [k, v] of this.opened) {
      const next = v + ((k === key ? 1 : 0) - v) * ease;
      if (k !== key && next < 0.004) this.opened.delete(k);
      else this.opened.set(k, next);
    }
    // Close up, distance does the dimming instead.
    this.others += ((key && this.rig.level === 0 && !this.calm ? hover.others : 1) - this.others) * ease;

    // In the grid the project turns toward the pointer on it; close up, toward the pointer anywhere.
    const turn = this.turning.value;
    let x = this.rig.leanX * space.follow;
    let y = this.rig.leanY * space.follow;
    const at = this.rig.level === 0 && this.pointer && this.drawn.find(it => same(it, this.pointed));
    if (at && this.pointer) {
      x = Math.max(-1, Math.min(1, (this.pointer.x - at.sx) / (at.scale * CLIP_ASPECT * 0.5))) * hover.turn;
      y = Math.max(-1, Math.min(1, (this.pointer.y - at.sy) / (at.scale * 0.5))) * hover.turn;
    } else if (this.rig.level === 0) {
      // Nothing pointed at: keep the last turn while the project settles back.
      x = turn.x;
      y = turn.y;
    }
    turn.x += (x - turn.x) * ease;
    turn.y += (y - turn.y) * ease;
    turn.z = space.tilt * near;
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
      const hit = this.rig.planeHit(px, py, this.corner, z);
      x = Math.max(x, Math.abs(hit.x));
      y = Math.max(y, Math.abs(hit.y));
    }
    return { x, y };
  }

  private put(batch: Batch, x: number, y: number, z: number, blur: number, light: number, size: number, turn: number) {
    // prettier-ignore
    if (batch.count * 3 >= batch.center.array.length) return;
    batch.center.setXYZ(batch.count, x, y, z);
    batch.state.setXYZW(batch.count, blur, light, size, turn);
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
    const { rig, cards } = this;
    const { near, grow, spread, scatter, fade } = GALAXY.space;
    for (const b of cards) b.count = 0;
    this.nearest.fill(Infinity);
    const { focus, width, height, distance, zoom } = rig;
    const loose = smooth((zoom - 0.1) / 0.85);
    const fx = focus.x;
    const fy = focus.y + GALAXY.size.raise * loose;
    let { x: rx, y: ry } = this.reach(0);
    rx = Math.max(rx, loose && CELL_W * 4.5);
    ry = Math.max(ry, loose && CELL_H * 4.5);
    const c0 = Math.floor((fx - rx) / CELL_W);
    const c1 = Math.ceil((fx + rx) / CELL_W);
    const r0 = Math.floor((-fy - ry) / CELL_H);
    const r1 = Math.ceil((-fy + ry) / CELL_H);
    const items: Item[] = [];
    for (let row = r0; row <= r1; row++)
      for (let col = c0; col <= c1; col++) {
        const dx = cellX(col) - fx;
        const dy = cellY(row) - fy;
        let push = 0;
        if (loose) {
          const d = Math.hypot(dx / CELL_W, dy / CELL_H);
          const vary = 0.75 + 0.6 * hash01(17, col, row);
          push = loose * smooth((d - 0.3) / 0.6) * near * grow ** Math.max(0, d - 1) * vary;
        }
        const k = (1 + push / distance) ** spread;
        // The further back, the more room to stray: the offset looks the same size at any distance.
        const ox = push * scatter * (hash01(18, col, row) - 0.5);
        const oy = push * scatter * (hash01(19, col, row) - 0.5) * 1.4;
        const v = this.toView(fx + dx * k + ox, fy + dy * k + oy, -push, this.center);
        const s = rig.viewToScreen(v.x, v.y, -v.z, this.spot);
        const r = s.scale * 0.95;
        if (s.x < -r || s.x > width + r || s.y < -r || s.y > height + r) continue;
        const index = projectAt({ col, row });
        items.push({ col, row, index, x: v.x, y: v.y, z: v.z, push, scale: s.scale, sx: s.x, sy: s.y });
      }
    // Far ones first, so nearer ones cover them.
    items.sort((a, b) => a.z - b.z);
    items.forEach((it, order) => {
      const { index: i } = it;
      this.nearest[i] = Math.min(this.nearest[i], Math.hypot(it.sx - width / 2, it.sy - height / 2));
      const open = this.opened.get(keyOf(it)) ?? 0;
      const away = 1 / (1 + it.push / fade);
      const dim = this.others * away;
      const light = dim + (VOID.hover.liftBrightness * (it.push > 0.5 ? Math.max(0.75, away) : 1) - dim) * open;
      // The one you are at close up is as big as it gets; everything else comes forward when pointed at.
      const lift = 1 + (GALAXY.hover.lift - 1) * open * (it.push > 0.5 ? 1 : 1 - loose);
      const turn = Math.max(open, it.push < 0.5 ? loose : 0);
      this.put(cards[i], it.x, it.y, it.z, Math.min(1.5, it.push * 0.25) * (1 - open), light, lift, turn);
      cards[i].mesh.renderOrder = order;
    });
    this.drawn = items.reverse();
    for (const b of cards) this.flush(b);
  }

  /** The project under a screen point, nearest first. */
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
    const under = this.pointer && !this.pressed.size && still ? this.hit(this.pointer.x, this.pointer.y) : null;
    this.setCursor(under ? 'pointer' : 'grab');
    if (!same(under, this.candidate)) {
      this.candidate = under && { col: under.col, row: under.row };
      this.candidateSince = now;
    }
    // A moment's rest first, so crossing the grid does not set everything off; staying on one keeps it.
    const rested = now - this.candidateSince >= (this.calm ? GALAXY.hover.calmMs : GALAXY.hover.restMs);
    this.pointed = under && (rested || same(this.candidate, this.pointed)) ? this.candidate : null;

    // In the grid the text belongs to the project pointed at; close up, to the one you are at.
    let active = this.pointed;
    if (rig.level === 1) active = !this.moved && still && rig.zoom > 0.85 ? rig.centre : null;
    if (same(active, this.activeCell)) return;
    this.activeCell = active;
    this.setView({ active: active && projectAt(active), activeKey: active ? keyOf(active) : '' });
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
      this.used();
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
      if (!this.front) return;
      // Over a window it points at nothing here, but a drag that started here goes on.
      const here = this.pressed.size > 0 || host.contains(e.target as Node);
      if (here) this.used();
      else this.near = false;
      this.pointer = e.pointerType === 'touch' || !here ? null : { x: e.clientX, y: e.clientY };
      if (e.pointerType !== 'touch' && !this.calm)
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
        this.used();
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
      this.used();
      if (this.pressed.size) return;
      this.rig.zoomBy(Math.log2(e.scale / scale) * 1.1, e.clientX, e.clientY, performance.now());
      scale = e.scale;
      this.on.onTravel();
    });
    add(host, 'gestureend', e => e.preventDefault());

    add<KeyboardEvent>(window, 'keydown', e => {
      if (this.host.closest('[inert]')) return; // search or a page is on top, and the keys are its
      this.usedAt = performance.now();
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
        this.stopVideos();
      } else this.start();
    });
    add(this.canvas, 'webglcontextlost', e => {
      e.preventDefault();
      lastPlace = this.opening ? lastPlace : this.rig.place;
      this.on.onLost();
    });
    const observer = new ResizeObserver(() => this.resize());
    observer.observe(host);
    this.cleanups.push(() => observer.disconnect());
  }

  private used() {
    this.near = true;
    this.usedAt = performance.now();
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
    // A finger cannot point, so its first tap goes to the project (which shows its information) and the second opens it.
    if (rig.level === 1 ? same(cell, rig.centre) : !this.lastTouch) this.open(cell, under.index);
    else rig.flyTo(1, cell);
  }

  /** Move in on a project and hand over to its page. */
  private open(cell: Cell, index: number) {
    if (this.opening) return;
    this.opening = true;
    lastPlace = this.rig.place;
    this.rig.flyTo(1, cell);
    this.on.onOpen(galaxyProjects[index].id);
  }

  /* ── For the controls around the canvas ───────────────────────────────── */

  /** Bring the projects up out of the dark, once. Behind a window they are there already; only what is still loading fades in. */
  wake() {
    if (this.wakeAt[0] < Infinity) return;
    this.usedAt = performance.now();
    if (this.calm) {
      this.wakeAt.fill(this.time);
      this.cards.forEach(({ mesh }, i) => (mesh.material.uniforms.uReady.value = this.clips.clips[i].ready ? 1 : 0));
      return;
    }
    galaxyProjects.forEach((_, i) => (this.wakeAt[i] = this.time + Math.random() * GALAXY.wake));
    if (this.rig.level === 0) this.rig.zoom = 0.3; // they drift back into place as they do
  }

  toProject(index: number) {
    this.lastTouch = false;
    this.usedAt = performance.now();
    const { focus } = this.rig;
    this.rig.flyTo(1, nearestCopy(index, focus.x, focus.y));
  }

  in() {
    this.usedAt = performance.now();
    if (this.rig.level === 0) this.rig.flyTo(1);
  }

  out() {
    this.usedAt = performance.now();
    if (this.rig.level === 1) this.rig.flyTo(0);
  }

  /** Numbers for the measuring script. */
  stats() {
    return {
      uploads: this.clips.uploads,
      cost: this.clips.cost,
      pixelRatio: this.pixelRatio,
      zoom: this.rig.zoom,
      cards: this.cards.reduce((n, b) => n + b.count, 0),
    };
  }

  dispose() {
    this.disposed = true;
    this.stop();
    for (const fn of this.cleanups) fn();
    this.clips.dispose();
    for (const { mesh } of this.cards) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
    this.host.style.cursor = '';
  }
}
