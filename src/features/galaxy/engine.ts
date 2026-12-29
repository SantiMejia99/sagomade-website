import * as THREE from 'three';
import { VOID, hash01 } from '@/components/playground/void-config';
import { galaxyProjects } from './categories';
import { ClipPool } from './clips';
import { GALAXY } from './config';
import { buildDust, buildLayout, buildLinks, CLIP_ASPECT, DUST_STRIDE, LINK_STRIDE } from './layout';
import { Rig, type Level, type Projected } from './rig';
import { clipFragment, clipVertex, dustFragment, dustVertex, linkFragment, linkVertex } from './shaders';

export type View = {
  level: Level;
  category: number;
  /** Index of the project the readout is on, or null. */
  active: number | null;
  /** Index of the category under the pointer (all-categories level only), or null. */
  hoverCategory: number | null;
  touch: boolean;
};

type Callbacks = {
  onView: (view: View) => void;
  onOpen: (projectId: number) => void;
  onTravel: () => void;
  onFail: () => void;
};

type Card = {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  screen: Projected;
  open: number;
  bright: number;
  scale: number;
  ready: number;
  period: number;
  phase: number;
};

/** The last project opened, so coming back from a project page returns you to where you left. */
let lastPlace: { level: Level; category: number; project: number } | null = null;

const vec3 = () => ({ value: new THREE.Vector3() });

export class GalaxyEngine {
  readonly rig: Rig;
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.Camera();
  private readonly cards: Card[] = [];
  private readonly clips: ClipPool;
  private readonly phone: boolean;
  private portrait: boolean;
  private map: THREE.Object3D[] = [];
  private pixelRatio = 1;
  private slowFrames = 0;

  private readonly shared = {
    uEye: vec3(),
    uRight: vec3(),
    uUp: vec3(),
    uBack: vec3(),
    uFocal: { value: 1 },
    uAspect: { value: 1 },
    uTime: { value: 0 },
    uPixel: { value: 1 },
    uHeight: { value: 1 },
    uDustDim: { value: 1 },
    uLinkDim: { value: 1 },
  };

  private raf = 0;
  private last = 0;
  private time = 0;
  private playedAt = 0;
  private readonly wanted = new Set<number>();

  private view: View = { level: 0, category: 0, active: null, hoverCategory: null, touch: false };
  private candidate: number | null = null;
  private candidateCategory: number | null = null;
  private candidateSince = 0;
  private pointer: { x: number; y: number } | null = null;
  private lastTouch = false;
  private pressed: Map<number, { x: number; y: number }> = new Map();
  private pressAt = { x: 0, y: 0 };
  private moved = false;
  private pinchDistance = 0;
  private opening = false;

  private readonly cleanups: (() => void)[] = [];
  private labels: (HTMLElement | null)[] = [];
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
    this.renderer.sortObjects = true;
    host.prepend(this.canvas);

    this.portrait = window.innerHeight > window.innerWidth;
    this.rig = new Rig(buildLayout(this.portrait));
    this.clips = new ClipPool(
      galaxyProjects.map(p => p.id),
      Math.min(4, this.renderer.capabilities.getMaxAnisotropy())
    );
    this.buildCards();
    this.buildMap();
    this.resize();
    if (lastPlace) {
      this.rig.flyTo(lastPlace.level, { category: lastPlace.category, project: lastPlace.project });
      this.rig.zoom = Math.max(0, lastPlace.level - 0.35);
      Object.assign(this.rig.focus, this.rig.focusTarget);
    } else {
      this.rig.flyTo(0);
      Object.assign(this.rig.focus, this.rig.focusTarget);
      this.rig.zoom = -0.3; // arrive by drifting in a little
    }
    this.listen();
    this.start();
  }

  /* ── Scene ────────────────────────────────────────────────────────────── */

  private buildCards() {
    const geometry = new THREE.PlaneGeometry(1, 1, 18, 14);
    const { uFocal, uAspect, uTime } = this.shared;
    galaxyProjects.forEach((_, i) => {
      const material = new THREE.ShaderMaterial({
        vertexShader: clipVertex,
        fragmentShader: clipFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uFocal,
          uAspect,
          uTime,
          uCenter: vec3(),
          uScale: { value: 1 },
          uMap: { value: this.clips.clips[i].texture },
          uOpen: { value: 0 },
          uBright: { value: 1 },
          uScrim: { value: 0 },
          uReady: { value: 0 },
          uFringe: { value: GALAXY.lens.fringe },
        },
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      const { minPeriod, maxPeriod } = GALAXY.float;
      this.cards.push({
        mesh,
        screen: { x: 0, y: 0, depth: 0, scale: 0 },
        open: 0,
        bright: 0,
        scale: 1,
        ready: 0,
        period: minPeriod + (maxPeriod - minPeriod) * hash01(61, i),
        phase: hash01(62, i) * Math.PI * 2,
      });
    });
  }

  /** Dust and synapses; rebuilt when a phone is turned, because the map is laid out for its shape. */
  private buildMap() {
    for (const o of this.map) {
      this.scene.remove(o);
      const { geometry, material } = o as THREE.Points<THREE.BufferGeometry, THREE.Material>;
      geometry.dispose();
      material.dispose();
    }
    const s = this.shared;
    const base = { uEye: s.uEye, uRight: s.uRight, uUp: s.uUp, uBack: s.uBack, uFocal: s.uFocal, uAspect: s.uAspect, uTime: s.uTime }; // prettier-ignore
    const flags = { transparent: true, depthTest: false, depthWrite: false } as const;
    const geometryOf = (data: Float32Array, stride: number, from: number, count: number) => {
      const buffer = new THREE.InterleavedBuffer(data.subarray(from * stride, (from + count) * stride), stride);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(buffer, 3, 0));
      g.setAttribute('aInfo', new THREE.InterleavedBufferAttribute(buffer, 3, 3));
      return g;
    };

    const count = this.phone ? GALAXY.dust.phone : GALAXY.dust.desktop;
    const dust = buildDust(this.rig.layout, count);
    const dustMaterial = () =>
      new THREE.ShaderMaterial({
        ...flags,
        vertexShader: dustVertex,
        fragmentShader: dustFragment,
        uniforms: { ...base, uPixel: s.uPixel, uHeight: s.uHeight, uDim: s.uDustDim },
      });
    const below = new THREE.Points(geometryOf(dust.data, DUST_STRIDE, 0, dust.split), dustMaterial());
    const above = new THREE.Points(geometryOf(dust.data, DUST_STRIDE, dust.split, count - dust.split), dustMaterial());
    const links = buildLinks(this.rig.layout);
    const lines = new THREE.LineSegments(
      geometryOf(links, LINK_STRIDE, 0, links.length / LINK_STRIDE),
      new THREE.ShaderMaterial({
        ...flags,
        vertexShader: linkVertex,
        fragmentShader: linkFragment,
        uniforms: { ...base, uDim: s.uLinkDim },
      })
    );
    below.renderOrder = 0;
    lines.renderOrder = 1;
    above.renderOrder = 1000;
    this.map = [below, lines, above];
    for (const o of this.map) {
      o.frustumCulled = false;
      this.scene.add(o);
    }
  }

  private resize() {
    const width = this.host.clientWidth || window.innerWidth;
    const height = this.host.clientHeight || window.innerHeight;
    const portrait = height > width;
    if (portrait !== this.portrait) {
      this.portrait = portrait;
      this.rig.layout = buildLayout(portrait);
      this.buildMap();
      this.rig.resize(width, height);
      this.rig.flyTo(this.rig.level, { category: this.rig.category, project: this.rig.project });
    }
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.phone ? GALAXY.dpr.phone : GALAXY.dpr.desktop);
    this.rig.resize(width, height);
    this.applySize();
  }

  private applySize() {
    const { width, height, aspect, focal } = this.rig;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.shared.uPixel.value = this.pixelRatio;
    this.shared.uHeight.value = height;
    this.shared.uAspect.value = aspect;
    this.shared.uFocal.value = focal;
  }

  /* ── DOM that follows the scene ───────────────────────────────────────── */

  setLabel(index: number, el: HTMLElement | null) {
    this.labels[index] = el;
  }

  setReadout(el: HTMLElement | null) {
    this.readout = el;
    this.readoutWidth = 0;
    if (el) this.placeReadout();
  }

  private placeReadout() {
    const { active } = this.view;
    if (!this.readout || active === null) return;
    const card = this.cards[active];
    // Follow the picture as the lens draws it: the ends of a line across its lower part, and its bottom edge.
    const c = card.mesh.material.uniforms.uCenter.value as THREE.Vector3;
    const half = (card.scale * CLIP_ASPECT) / 2;
    const low = c.y - card.scale * 0.42;
    const left = this.rig.viewToScreen(c.x - half, low, -c.z, this.labelPoint).x;
    const right = this.rig.viewToScreen(c.x + half, low, -c.z, this.labelPoint).x;
    const bottom = this.rig.viewToScreen(c.x, c.y - card.scale / 2, -c.z, this.labelPoint).y;
    const w = right - left;
    if (Math.abs(w - this.readoutWidth) > 2) {
      this.readoutWidth = w;
      this.readout.style.width = `${Math.round(w)}px`;
      this.readout.style.setProperty('--gx-size', `${Math.min(16, Math.max(11.5, w / 44)).toFixed(1)}px`);
      this.readout.style.setProperty('--gx-pad', `${Math.round(Math.max(14, w * 0.045))}px`);
    }
    this.readout.style.transform = `translate3d(${left.toFixed(1)}px, ${bottom.toFixed(1)}px, 0) translateY(-100%)`;
  }

  private readonly labelPoint: Projected = { x: 0, y: 0, depth: 0, scale: 0 };

  private placeLabels() {
    const { rig } = this;
    const z = rig.zoom;
    rig.layout.categories.forEach((c, i) => {
      const el = this.labels[i];
      if (!el) return;
      const at = rig.toScreen({ x: c.x, y: c.y - c.ry - 0.12, z: c.z }, this.labelPoint);
      const current = i === rig.category;
      // At category level the other names stay, faintly, as signposts.
      let opacity = current ? 1 - Math.min(1, Math.max(0, z * 2.2)) : 1 - 0.45 * Math.min(1, Math.max(0, z));
      opacity *= 1 - Math.min(1, Math.max(0, (z - 1) * 2));
      const { hoverCategory } = this.view;
      if (hoverCategory !== null && hoverCategory !== i) opacity *= 0.45;
      const hidden = opacity < 0.02 || at.depth < 0.1;
      el.style.visibility = hidden ? 'hidden' : 'visible';
      if (hidden) return;
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0) translate(-50%, 0)`;
    });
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

    const { rig, shared, view } = this;
    rig.step(now, dt);

    shared.uTime.value = this.time;
    shared.uEye.value.copy(rig.eye);
    shared.uRight.value.copy(rig.right);
    shared.uUp.value.copy(rig.up);
    shared.uBack.value.copy(rig.back);
    shared.uDustDim.value = 1 - 0.55 * Math.min(1, Math.max(0, rig.zoom - 0.2) / 1.4);
    shared.uLinkDim.value = 1 - 0.4 * Math.min(1, Math.max(0, rig.zoom - 1));

    this.updateCards(dt);
    this.updateHover(now);
    this.updatePlaying(now);
    this.clips.upload(now, i => this.cards[i].screen.scale);
    this.placeLabels();
    this.placeReadout();
    this.renderer.render(this.scene, this.camera);

    const { level, category } = rig;
    if (level !== view.level || category !== view.category) this.setView({ level, category });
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

  private readonly point = { x: 0, y: 0, z: 0 };

  private updateCards(dt: number) {
    const { rig, view, cards } = this;
    const ease = 1 - Math.exp(-dt * GALAXY.hover.open);
    const slow = 1 - Math.exp(-dt * 6);
    const z = rig.zoom;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const node = rig.layout.projects[i];
      const t = (this.time / card.period) * Math.PI * 2 + card.phase;
      const p = this.point;
      p.x = node.x + Math.sin(t) * GALAXY.float.amp;
      p.y = node.y + Math.cos(t * 0.83) * GALAXY.float.amp;
      p.z = node.z;
      rig.toScreen(p, card.screen);

      const active = view.active === i;
      const category = galaxyProjects[i].category;
      let bright = 1;
      if (view.active !== null) bright = active ? VOID.hover.liftBrightness : GALAXY.hover.others;
      else if (view.hoverCategory !== null) bright = category === view.hoverCategory ? 1.05 : GALAXY.hover.others;
      else if (z > 0.5) bright = category === rig.category ? 1 : 1 - 0.5 * Math.min(1, (z - 0.5) * 2);
      if (z > 1.5 && i !== rig.project) bright = Math.min(bright, 0.3);
      card.bright += (bright - card.bright) * slow;
      card.open += ((active ? 1 : 0) - card.open) * ease;
      const far = 1 + (GALAXY.overviewScale - 1) * Math.min(1, Math.max(0, 1 - z));
      card.scale += ((active && z < 1.5 ? GALAXY.hover.lift : far) - card.scale) * ease;
      if (this.clips.clips[i].ready) card.ready = Math.min(1, card.ready + dt * 3.5);

      const u = card.mesh.material.uniforms;
      const dx = p.x - rig.eye.x;
      const dy = p.y - rig.eye.y;
      const dz = p.z - rig.eye.z;
      u.uCenter.value.set(
        dx * rig.right.x + dy * rig.right.y + dz * rig.right.z,
        dx * rig.up.x + dy * rig.up.y + dz * rig.up.z,
        -card.screen.depth
      );
      u.uScale.value = card.scale;
      u.uOpen.value = card.open;
      u.uScrim.value = card.open;
      u.uBright.value = card.bright;
      u.uReady.value = card.ready;
      card.mesh.visible = card.screen.depth > 0.15 && this.onScreen(card.screen, 0);
      // Farther first; the active one on top.
      card.mesh.renderOrder = active ? 900 : 500 - Math.min(400, card.screen.depth * 10);
    }
  }

  private onScreen(s: Projected, margin: number) {
    const r = s.scale * 0.8 + margin;
    return s.x > -r && s.x < this.rig.width + r && s.y > -r && s.y < this.rig.height + r;
  }

  private updatePlaying(now: number) {
    if (now - this.playedAt < 160) return;
    this.playedAt = now;
    const limit = this.phone ? GALAXY.clips.phone : GALAXY.clips.desktop;
    const { width, height } = this.rig;
    const near = this.cards
      .map((card, i) => ({ i, s: card.screen }))
      .filter(({ s }) => s.depth > 0.15 && this.onScreen(s, 60))
      .map(({ i, s }) => ({ i, d: Math.hypot(s.x - width / 2, s.y - height / 2) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, limit);
    this.wanted.clear();
    for (const { i } of near) this.wanted.add(i);
    this.clips.play(this.wanted);
  }

  /* ── What is under the pointer ────────────────────────────────────────── */

  private cardAt(x: number, y: number): number | null {
    let best: number | null = null;
    let bestOrder = -Infinity;
    this.cards.forEach((card, i) => {
      if (!card.mesh.visible) return;
      const s = card.screen;
      const size = (s.scale * card.scale) / 2;
      const dx = Math.abs(x - s.x);
      const dy = Math.abs(y - s.y);
      const inside = card.open > 0.5 ? dx < size * CLIP_ASPECT && dy < size : Math.hypot(dx, dy) < size;
      if (inside && card.mesh.renderOrder > bestOrder) {
        best = i;
        bestOrder = card.mesh.renderOrder;
      }
    });
    return best;
  }

  private categoryAt(x: number, y: number): number | null {
    let best: number | null = null;
    let bestD = 1;
    this.rig.layout.categories.forEach((c, i) => {
      if (!c.projects.length) return;
      const s = this.rig.toScreen(c, this.labelPoint);
      const d = Math.hypot((x - s.x) / ((c.rx + 0.35) * s.scale), (y - s.y) / ((c.ry + 0.5) * s.scale));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  private updateHover(now: number) {
    const { rig, view } = this;
    const level = rig.level;
    const still = rig.speed < 0.35 && Math.abs(rig.zoom - rig.zoomTarget) < 0.12;

    if (level === 2) {
      // Close up, the project you are at always carries its information.
      const there = !this.moved && Math.abs(rig.zoom - 2) < 0.25 ? rig.project : null;
      if (view.active !== there) this.setView({ active: there, hoverCategory: null });
      this.setCursor(this.pointer && this.cardAt(this.pointer.x, this.pointer.y) !== null ? 'pointer' : 'grab');
      return;
    }

    const free = this.pointer && !this.pressed.size && still;
    const card = free && level === 1 ? this.cardAt(this.pointer!.x, this.pointer!.y) : null;
    const category = free && level === 0 ? this.categoryAt(this.pointer!.x, this.pointer!.y) : null;
    if (card !== this.candidate || category !== this.candidateCategory) {
      this.candidate = card;
      this.candidateCategory = category;
      this.candidateSince = now;
    }
    this.setCursor(card !== null || category !== null ? 'pointer' : 'grab');
    const rested = now - this.candidateSince >= GALAXY.hover.restMs;
    if (rested || !free) {
      if (view.active !== card || view.hoverCategory !== category)
        this.setView({ active: card, hoverCategory: category });
    }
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
        this.rig.pinchStart();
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
        this.rig.pinch(Math.log2(d / (this.pinchDistance || d)) * 1.1, (a.x + b.x) / 2, (a.y + b.y) / 2);
        this.pinchDistance = d;
        this.on.onTravel();
        return;
      }
      if (!this.moved && Math.hypot(p.x - this.pressAt.x, p.y - this.pressAt.y) > GALAXY.drag.threshold) {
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
      if (this.moved || cancelled) this.rig.dragEnd();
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
        const { wheel, pinch, scrollDownGoesIn } = GALAXY.travel;
        // Browsers report a trackpad pinch as ctrl + wheel, negative when spreading.
        const levels = e.ctrlKey ? -e.deltaY * pinch : e.deltaY * unit * wheel * (scrollDownGoesIn ? 1 : -1);
        if (levels) this.rig.wheel(levels, e.clientX, e.clientY, performance.now());
        this.on.onTravel();
      },
      { passive: false }
    );
    // Safari reports trackpad pinches as its own gesture events.
    type Gesture = Event & { scale: number; clientX: number; clientY: number };
    let scale = 1;
    add<Gesture>(host, 'gesturestart', e => {
      e.preventDefault();
      if (this.pressed.size) return;
      scale = 1;
      this.rig.pinchStart();
    });
    add<Gesture>(host, 'gesturechange', e => {
      e.preventDefault();
      if (this.pressed.size) return;
      this.rig.pinch(Math.log2(e.scale / scale) * 1.1, e.clientX, e.clientY);
      scale = e.scale;
    });
    add<Gesture>(host, 'gestureend', e => {
      e.preventDefault();
      if (!this.pressed.size) this.rig.pinchEnd();
    });

    add<KeyboardEvent>(window, 'keydown', e => {
      if (e.key === 'Escape') this.out();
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
    const card = this.cardAt(x, y);
    this.on.onTravel();
    if (rig.level === 0) {
      const category = card !== null ? galaxyProjects[card].category : this.categoryAt(x, y);
      if (category !== null) rig.flyTo(1, { category });
      else rig.dragEnd();
      return;
    }
    if (card === null) {
      rig.dragEnd();
      return;
    }
    // A finger cannot hover, so its first tap travels to the project (which shows its information) and the second opens.
    if (rig.level === 2 ? card === rig.project : !this.lastTouch) this.open(card);
    else rig.flyTo(2, { project: card });
  }

  /** Dive into a project and hand over to its page. */
  open(index: number) {
    if (this.opening) return;
    this.opening = true;
    this.rig.flyTo(2, { project: index });
    lastPlace = { level: 2, category: this.rig.category, project: index };
    this.on.onOpen(galaxyProjects[index].id);
  }

  /* ── For the controls around the canvas ───────────────────────────────── */

  toCategory(category: number) {
    this.rig.flyTo(1, { category });
  }

  toProject(index: number) {
    this.lastTouch = false;
    this.rig.flyTo(2, { project: index });
  }

  toAll() {
    this.rig.flyTo(0);
  }

  in() {
    const { rig } = this;
    if (rig.level === 0) rig.flyTo(1, { category: rig.nearestCategory(rig.focus) });
    else if (rig.level === 1) {
      const c = rig.layout.categories[rig.category];
      const nearest = [...c.projects].sort((a, b) => {
        const d = (i: number) =>
          Math.hypot(rig.layout.projects[i].x - rig.focus.x, rig.layout.projects[i].y - rig.focus.y);
        return d(a) - d(b);
      })[0];
      if (nearest !== undefined) rig.flyTo(2, { project: nearest });
    }
  }

  out() {
    const { rig } = this;
    if (rig.level === 2) rig.flyTo(1, { category: rig.category });
    else if (rig.level === 1) rig.flyTo(0);
  }

  /** Numbers for the measuring script. */
  stats() {
    return { uploads: this.clips.uploads, pixelRatio: this.pixelRatio, zoom: this.rig.zoom };
  }

  dispose() {
    this.stop();
    for (const fn of this.cleanups) fn();
    this.clips.dispose();
    this.cards[0]?.mesh.geometry.dispose();
    for (const card of this.cards) card.mesh.material.dispose();
    for (const o of this.map) {
      const { geometry, material } = o as THREE.Points<THREE.BufferGeometry, THREE.Material>;
      geometry.dispose();
      material.dispose();
    }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
    this.host.style.cursor = '';
  }
}
