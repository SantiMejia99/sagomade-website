import { GALAXY } from './config';
import type { Layout, Vec3 } from './layout';
import { CLIP_ASPECT } from './layout';
import { angleToRadius, focalLength, radiusToAngle } from './lens';

/** 0 = all categories, 1 = one category, 2 = one project. Travel between them is continuous. */
export type Level = 0 | 1 | 2;

const T = GALAXY.travel;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const vec = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });

/** One step of a critically damped spring, exact for any frame time. Returns [value, velocity]. */
function spring(value: number, velocity: number, target: number, rate: number, dt: number): [number, number] {
  const e = Math.exp(-rate * dt);
  const d = value - target;
  const c = velocity + rate * d;
  return [target + (d + c * dt) * e, (velocity - rate * c * dt) * e];
}

export type Projected = { x: number; y: number; depth: number; scale: number };

/**
 * The camera and everything that moves it. Input handlers only set intentions (a grabbed point, a target level);
 * step() turns them into one position per frame, so the picture never waits on, or doubles up, input events.
 */
export class Rig {
  layout: Layout;
  width = 1;
  height = 1;
  aspect = 1;
  focal = 1;

  // Camera, refreshed by step().
  readonly right = vec(1, 0, 0);
  readonly up = vec(0, 1, 0);
  readonly back = vec(0, 0, 1);
  readonly eye = vec(0, 0, 10);

  zoom = 0;
  zoomTarget: number = 0;
  readonly focus = vec();
  readonly focusTarget = vec();
  category = 0;
  project = 0;
  /** Screen heights per second, for "is it still enough to hover". */
  speed = 0;

  private zoomV = 0;
  private readonly focusV = vec();
  private distances: [number, number[], number] = [10, [], 2];
  private categoryDistance = 5;
  private distance = 10;
  private mode: 'spring' | 'drag' | 'glide' = 'spring';
  private pinching = false;

  // Drag: the point of the map that was grabbed, and where the pointer is now.
  private readonly grab = vec();
  private pointerX = 0;
  private pointerY = 0;
  private samples: { t: number; x: number; y: number }[] = [];
  private readonly glideTo = vec();

  // Scroll gesture: the level it started on, so one flick moves one level, and where it is heading.
  private base = 0;
  private heading: { goal: number; at: Vec3 } | null = null;
  private lastWheel = -1e9;
  private lastDelta = 0;
  private arrived = false;

  private leanX = 0;
  private leanY = 0;
  private leanTX = 0;
  private leanTY = 0;

  constructor(layout: Layout) {
    this.layout = layout;
  }

  /* ── Size and framing ─────────────────────────────────────────────────── */

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.aspect = width / height;
    this.focal = focalLength(this.aspect);
    const phone = width < 640;
    const fit = GALAXY.fit;

    const project = Math.max(
      this.fitDistance(
        [
          [CLIP_ASPECT / 2, 0],
          [0, 0.5],
        ],
        fit.project,
        0
      ),
      0.6
    );
    // Closest a category gets framed: neighbours always stay in view, so there is somewhere to look around to.
    const discAngle = radiusToAngle((phone ? fit.minDiscPhone : fit.minDisc) / height, this.focal);
    const farthest = 0.5 / Math.tan(Math.max(0.02, discAngle));
    const categories = this.layout.categories.map(c => {
      const d = this.fitDistance(
        [
          [c.rx, 0],
          [0, c.ry],
        ],
        fit.category,
        0
      );
      return clamp(d, Math.min(project * 1.9, farthest), farthest);
    });
    const { halfW, halfH } = this.layout;
    const pitch = GALAXY.pitch[0];
    const galaxy = this.fitDistance([[halfW, 0], [halfW * 0.7, halfH * 0.7], [halfW * 0.7, -halfH * 0.7], [0, halfH], [0, -halfH]], this.aspect < 1 ? fit.galaxyPortrait : fit.galaxy, pitch); // prettier-ignore
    this.distances = [Math.max(galaxy, farthest * 1.35), categories, project];
    this.categoryDistance = categories[this.category] ?? categories[0];
  }

  /** Smallest camera distance that keeps every point inside the given share of the screen. */
  private fitDistance(points: number[][], share: { w: number; h: number }, pitch: number) {
    const sin = Math.sin(pitch);
    const cos = Math.cos(pitch);
    const fits = (d: number) =>
      points.every(([x, y]) => {
        const vy = y * cos;
        const depth = d - y * -sin;
        const l = Math.hypot(x, vy);
        if (depth <= 0.05) return false;
        const r = angleToRadius(Math.atan2(l, depth), this.focal);
        return (Math.abs(x) / l) * r <= share.w * this.aspect && (Math.abs(vy) / l) * r <= share.h;
      });
    let lo = 0.1;
    let hi = 200;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  }

  /* ── Projection ───────────────────────────────────────────────────────── */

  /** World point to CSS pixels. `scale` is pixels per world unit there. */
  toScreen(p: Vec3, out: Projected): Projected {
    const dx = p.x - this.eye.x;
    const dy = p.y - this.eye.y;
    const dz = p.z - this.eye.z;
    const vx = dx * this.right.x + dy * this.right.y + dz * this.right.z;
    const vy = dx * this.up.x + dy * this.up.y + dz * this.up.z;
    const depth = -(dx * this.back.x + dy * this.back.y + dz * this.back.z);
    return this.viewToScreen(vx, vy, depth, out);
  }

  viewToScreen(vx: number, vy: number, depth: number, out: Projected): Projected {
    const l = Math.hypot(vx, vy);
    const r = angleToRadius(Math.atan2(l, depth), this.focal);
    const k = l > 1e-5 ? r / l : this.focal / depth;
    out.x = (this.width + vx * k * this.height) / 2;
    out.y = (this.height - vy * k * this.height) / 2;
    out.depth = depth;
    out.scale = (k * this.height) / 2;
    return out;
  }

  /** Where the ray under a screen point meets the plane the camera is focused on, relative to the focus point. */
  private planeHit(px: number, py: number, out: Vec3): Vec3 {
    const x = (px * 2 - this.width) / this.height;
    const y = (this.height - py * 2) / this.height;
    const r = Math.hypot(x, y);
    const angle = Math.min(radiusToAngle(r, this.focal), 1.45);
    const s = r > 1e-6 ? Math.sin(angle) / r : 0;
    const c = -Math.cos(angle);
    const rx = this.right.x * x * s + this.up.x * y * s + this.back.x * c;
    const ry = this.right.y * x * s + this.up.y * y * s + this.back.y * c;
    const rz = this.right.z * x * s + this.up.z * y * s + this.back.z * c;
    // Rays close to the horizon would land infinitely far away.
    const t = (this.distance * this.back.z) / Math.max(0.12, -rz);
    out.x = this.back.x * this.distance + rx * t;
    out.y = this.back.y * this.distance + ry * t;
    out.z = 0;
    return out;
  }

  /* ── Drag ─────────────────────────────────────────────────────────────── */

  dragStart(px: number, py: number) {
    const hit = this.planeHit(px, py, vec());
    this.grab.x = this.focus.x + hit.x;
    this.grab.y = this.focus.y + hit.y;
    this.pointerX = px;
    this.pointerY = py;
    this.samples.length = 0;
    this.mode = 'drag';
    this.heading = null;
    // Freeze any travel in progress where it is; letting go finishes it.
    this.zoomTarget = this.zoom;
    this.zoomV = 0;
    this.focusV.x = this.focusV.y = this.focusV.z = 0;
  }

  dragMove(px: number, py: number) {
    this.pointerX = px;
    this.pointerY = py;
  }

  dragEnd() {
    if (this.mode !== 'drag') return;
    const level = Math.round(this.zoom) as Level;
    // Velocity over the last 80 ms of movement.
    const last = this.samples[this.samples.length - 1];
    const first = this.samples.find(s => last && last.t - s.t < 0.08);
    let vx = 0;
    let vy = 0;
    if (last && first && last.t - first.t > 0.012) {
      vx = (last.x - first.x) / (last.t - first.t);
      vy = (last.y - first.y) / (last.t - first.t);
    }
    this.focusV.x = vx;
    this.focusV.y = vy;
    this.focusV.z = 0;
    const land = vec(this.focus.x + vx * GALAXY.drag.glide, this.focus.y + vy * GALAXY.drag.glide, this.focus.z);
    this.zoomTarget = level;
    this.base = level;
    if (level === 2) {
      // Close up, a flick lands on a project rather than between two.
      const p = this.nearestProject(land);
      this.project = p;
      this.setFocusTarget(this.layout.projects[p]);
      this.mode = 'spring';
      return;
    }
    const inside = this.clampToMap(land);
    if (inside) {
      Object.assign(this.glideTo, land);
      Object.assign(this.focusTarget, land);
      this.mode = 'glide';
    } else {
      this.setFocusTarget(land);
      this.mode = 'spring';
    }
  }

  private bounds() {
    // Nearly still when the whole map fits; free to reach every project once inside.
    const reach = lerp(0.35, 1, clamp(this.zoom, 0, 1));
    return { x: this.layout.halfW * reach, y: this.layout.halfH * reach };
  }

  /** Clamp in place; true if it was already inside. */
  private clampToMap(p: Vec3) {
    const b = this.bounds();
    const x = clamp(p.x, -b.x, b.x);
    const y = clamp(p.y, -b.y, b.y);
    const inside = x === p.x && y === p.y;
    p.x = x;
    p.y = y;
    return inside;
  }

  /* ── Travel ───────────────────────────────────────────────────────────── */

  private setFocusTarget(p: Vec3) {
    this.focusTarget.x = p.x;
    this.focusTarget.y = p.y;
    this.focusTarget.z = p.z;
  }

  flyTo(level: Level, target?: { category?: number; project?: number }) {
    if (target?.project !== undefined) {
      this.project = target.project;
      this.category = this.categoryOf(target.project);
    } else if (target?.category !== undefined) this.category = target.category;
    this.zoomTarget = level;
    this.base = level;
    this.heading = null;
    this.setFocusTarget(this.placeFor(level));
    this.mode = 'spring';
  }

  private placeFor(level: number): Vec3 {
    if (level <= 0) return vec(0, GALAXY.overviewY * this.layout.halfH);
    if (level === 1) return this.layout.categories[this.category];
    return this.layout.projects[this.project];
  }

  categoryOf(project: number) {
    return this.layout.categories.findIndex(c => c.projects.includes(project));
  }

  get level(): Level {
    return clamp(Math.round(this.zoomTarget), 0, 2) as Level;
  }

  /** Scroll wheel or trackpad: one gesture travels at most one level, however hard the flick. */
  wheel(levels: number, px: number, py: number, now: number) {
    if (this.mode === 'drag') return;
    const quiet = now - this.lastWheel > 110;
    // Inertia fades; a clearly stronger push is a new gesture.
    const pushed = this.arrived && Math.abs(levels) > Math.abs(this.lastDelta) * 1.6 + 0.01;
    this.lastWheel = now;
    this.lastDelta = levels;
    if (quiet || pushed) {
      this.base = Math.round(this.zoomTarget);
      this.arrived = false;
      this.heading = null;
    }
    if (this.arrived) return;
    this.travel(levels, px, py);
    if (this.zoomTarget === clamp(this.base + Math.sign(levels), 0, 2)) this.arrived = true;
  }

  pinchStart() {
    this.mode = 'spring';
    this.pinching = true;
    this.base = Math.round(this.zoomTarget);
    this.heading = null;
    this.setFocusTarget(this.focus);
  }

  pinch(levels: number, px: number, py: number) {
    this.travel(levels, px, py);
  }

  pinchEnd() {
    this.pinching = false;
    this.settle();
  }

  /** Move the target level, carrying the focus toward whatever is under the pointer so both arrive together. */
  private travel(levels: number, px: number, py: number) {
    const from = this.zoomTarget;
    const goal = clamp(levels > 0 ? Math.floor(from + 1e-6) + 1 : Math.ceil(from - 1e-6) - 1, 0, 2);
    if (goal === from) return;
    if (!this.heading || this.heading.goal !== goal) {
      if (levels > 0) {
        const hit = this.planeHit(px, py, vec());
        hit.x += this.focus.x;
        hit.y += this.focus.y;
        if (goal === 1) this.category = this.nearestCategory(hit);
        else {
          this.project = this.nearestOnScreen(px, py);
          this.category = this.categoryOf(this.project);
        }
      }
      this.heading = { goal, at: this.placeFor(goal) };
      this.mode = 'spring';
    }
    const next = levels > 0 ? Math.min(goal, from + levels) : Math.max(goal, from + levels);
    const share = (next - from) / (goal - from);
    const { at } = this.heading;
    this.focusTarget.x += (at.x - this.focusTarget.x) * share;
    this.focusTarget.y += (at.y - this.focusTarget.y) * share;
    this.focusTarget.z += (at.z - this.focusTarget.z) * share;
    this.zoomTarget = next;
  }

  /** Finish a part-way journey: onward if it was meant, otherwise back. */
  private settle() {
    const z = this.zoomTarget;
    if (Number.isInteger(z)) return;
    const moved = z - this.base;
    const goal = Math.abs(moved) > T.commit ? (moved > 0 ? Math.ceil(z) : Math.floor(z)) : Math.round(z);
    this.zoomTarget = goal;
    this.setFocusTarget(this.placeFor(goal));
    this.base = goal;
    this.heading = null;
  }

  lean(x: number, y: number) {
    this.leanTX = x;
    this.leanTY = y;
  }

  /* ── Nearest things ───────────────────────────────────────────────────── */

  nearestCategory(p: Vec3) {
    let best = 0;
    let bestD = Infinity;
    this.layout.categories.forEach((c, i) => {
      if (!c.projects.length) return;
      const d = Math.hypot((p.x - c.x) / (c.rx + 0.5), (p.y - c.y) / (c.ry + 0.5));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  private nearestProject(p: Vec3) {
    let best = 0;
    let bestD = Infinity;
    for (const q of this.layout.projects) {
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < bestD) {
        bestD = d;
        best = q.index;
      }
    }
    return best;
  }

  private readonly tmp: Projected = { x: 0, y: 0, depth: 0, scale: 0 };

  private nearestOnScreen(px: number, py: number) {
    let best = 0;
    let bestD = Infinity;
    for (const q of this.layout.projects) {
      const s = this.toScreen(q, this.tmp);
      const d = Math.hypot(px - s.x, py - s.y);
      if (s.depth > 0 && d < bestD) {
        bestD = d;
        best = q.index;
      }
    }
    return best;
  }

  /* ── One frame ────────────────────────────────────────────────────────── */

  step(now: number, dt: number) {
    if (!this.pinching && this.mode !== 'drag' && now - this.lastWheel > T.settleMs) this.settle();

    const fromX = this.focus.x;
    const fromY = this.focus.y;
    const fromD = this.distance;
    const rate = this.pinching ? T.rate * 2.6 : T.rate;
    [this.zoom, this.zoomV] = spring(this.zoom, this.zoomV, this.zoomTarget, rate, dt);
    if (Math.abs(this.zoom - this.zoomTarget) < 1e-4 && Math.abs(this.zoomV) < 1e-3) this.zoom = this.zoomTarget;

    // Distance is blended in log space, so travelling feels equally fast all the way in.
    const [d0, d1, d2] = this.distances;
    this.categoryDistance += (d1[this.category] - this.categoryDistance) * (1 - Math.exp(-dt * 5));
    const z = this.zoom;
    this.distance = Math.exp(
      z < 1
        ? lerp(Math.log(d0), Math.log(this.categoryDistance), z)
        : lerp(Math.log(this.categoryDistance), Math.log(d2), z - 1)
    );

    const leanK = 1 - Math.exp(-dt * 4);
    this.leanX += (this.leanTX - this.leanX) * leanK;
    this.leanY += (this.leanTY - this.leanY) * leanK;
    const lean = GALAXY.lean * (1 - 0.55 * clamp(z - 1, 0, 1));
    const p = GALAXY.pitch;
    const pitch = (z < 1 ? lerp(p[0], p[1], clamp(z, 0, 1)) : lerp(p[1], p[2], clamp(z - 1, 0, 1))) + this.leanY * lean;
    const yaw = this.leanX * lean;
    const sp = Math.sin(pitch);
    const cp = Math.cos(pitch);
    const sy = Math.sin(yaw);
    const cy = Math.cos(yaw);
    const { right, up, back, eye, focus, focusV } = this;
    right.x = cy;
    right.y = 0;
    right.z = -sy;
    back.x = sy * cp;
    back.y = -sp;
    back.z = cy * cp;
    up.x = back.y * right.z - back.z * right.y;
    up.y = back.z * right.x - back.x * right.z;
    up.z = back.x * right.y - back.y * right.x;

    if (this.mode === 'drag') {
      // Put the grabbed point exactly under the pointer: no easing, so nothing trails behind the hand.
      const hit = this.planeHit(this.pointerX, this.pointerY, this.scratch);
      const b = this.bounds();
      const soft = (v: number, max: number) =>
        Math.abs(v) <= max ? v : Math.sign(v) * (max + (Math.abs(v) - max) * GALAXY.drag.rubber);
      focus.x = soft(this.grab.x - hit.x, b.x);
      focus.y = soft(this.grab.y - hit.y, b.y);
      this.samples.push({ t: now / 1000, x: focus.x, y: focus.y });
      if (this.samples.length > 24) this.samples.shift();
      Object.assign(this.focusTarget, focus);
    } else if (this.mode === 'glide') {
      const k = 1 - Math.exp(-dt / GALAXY.drag.glide);
      focus.x += (this.glideTo.x - focus.x) * k;
      focus.y += (this.glideTo.y - focus.y) * k;
      focusV.x = (this.glideTo.x - focus.x) / GALAXY.drag.glide;
      focusV.y = (this.glideTo.y - focus.y) / GALAXY.drag.glide;
    } else {
      [focus.x, focusV.x] = spring(focus.x, focusV.x, this.focusTarget.x, rate, dt);
      [focus.y, focusV.y] = spring(focus.y, focusV.y, this.focusTarget.y, rate, dt);
      [focus.z, focusV.z] = spring(focus.z, focusV.z, this.focusTarget.z, rate, dt);
    }

    eye.x = focus.x + back.x * this.distance;
    eye.y = focus.y + back.y * this.distance;
    eye.z = focus.z + back.z * this.distance;

    // Looking around by hand moves you between categories and projects.
    if (this.mode !== 'spring') {
      if (z > 1.5) {
        this.project = this.nearestProject(focus);
        this.category = this.categoryOf(this.project);
      } else if (z > 0.5) this.category = this.nearestCategory(focus);
    }

    const moved = (Math.hypot(focus.x - fromX, focus.y - fromY) + Math.abs(this.distance - fromD)) / this.distance;
    this.speed = dt > 0 ? moved / dt : 0;
  }

  private readonly scratch = vec();
}
