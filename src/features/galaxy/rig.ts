import { GALAXY } from './config';
import {
  categoryPlace,
  CELL_H,
  CELL_W,
  cellX,
  cellY,
  CLIP_ASPECT,
  contentAt,
  nearestProjectCell,
  type Cell,
} from './layout';
import { angleToRadius, focalLength, radiusToAngle } from './lens';

/** 0 = everything, 1 = one category, 2 = one project. */
export type Level = 0 | 1 | 2;
export type Vec3 = { x: number; y: number; z: number };
export type Projected = { x: number; y: number; depth: number; scale: number };

const M = GALAXY.move;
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

/**
 * The camera and everything that moves it. Input handlers only set intentions (a grabbed point, a place to go);
 * step() turns them into one position per frame, so the picture never waits on, or doubles up, input events.
 */
export class Rig {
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
  zoomTarget = 0;
  readonly focus = vec();
  readonly focusTarget = vec();
  /** Screen heights per second, for "is it still enough to hover". */
  speed = 0;

  private zoomV = 0;
  private readonly focusV = vec();
  private distances: [number, number, number] = [10, 4, 2];
  distance = 10;
  /**
   * follow: the grid tracks a scroll. anchor: a point of the grid is held under the pointer (dragging, pinching).
   * glide: momentum after a drag. fly: a spring to somewhere.
   */
  private mode: 'follow' | 'anchor' | 'glide' | 'fly' = 'fly';
  private held = false; // fingers or button still down
  private lastInput = -1e9;
  /** The category zoomed into, until the view is moved somewhere else. */
  private chosen: number | null = null;

  // Zoom gesture: the level it started on, so one gesture moves one level, and where it is heading.
  private base = 0;
  private heading: { goal: number; x: number; y: number } | null = null;
  private lastZoom = -1e9;
  private lastDelta = 0;
  private arrived = false;

  private readonly grab = vec();
  private pointerX = 0;
  private pointerY = 0;
  private samples: { t: number; x: number; y: number }[] = [];

  leanX = 0;
  leanY = 0;
  private leanTX = 0;
  private leanTY = 0;

  /* ── Size and framing ─────────────────────────────────────────────────── */

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.aspect = width / height;
    this.focal = focalLength(this.aspect);
    const { reading, overview, overviewPortrait, project } = GALAXY.size;
    const portrait = width < height;
    const px = portrait
      ? width * reading.portraitOfWidth
      : clamp(Math.min(width * reading.ofWidth, height * reading.ofHeight), reading.min, reading.max);
    const distanceFor = (size: number) => (this.focal * height) / 2 / size;
    this.distances = [
      distanceFor(px * (portrait ? overviewPortrait : overview)),
      distanceFor(px),
      Math.min(distanceFor(px) * 0.8, this.fitProject(project)),
    ];
  }

  /** Distance at which one project fills the given share of the screen. */
  private fitProject(share: { w: number; h: number }) {
    const w = Math.tan(radiusToAngle(share.w * this.aspect, this.focal));
    const h = Math.tan(radiusToAngle(share.h, this.focal));
    return Math.max(CLIP_ASPECT / 2 / w, 0.5 / h);
  }

  /** Height of a project at the centre of the screen, px. */
  get unit() {
    return (this.focal * this.height) / 2 / this.distance;
  }

  /* ── Projection ───────────────────────────────────────────────────────── */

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

  /** Where the ray under a screen point meets a plane parallel to the grid, relative to the focus point. */
  planeHit(px: number, py: number, out: Vec3, z = 0): Vec3 {
    const x = (px * 2 - this.width) / this.height;
    const y = (this.height - py * 2) / this.height;
    const r = Math.hypot(x, y);
    const angle = Math.min(radiusToAngle(r, this.focal), 1.4);
    const s = r > 1e-6 ? Math.sin(angle) / r : 0;
    const c = -Math.cos(angle);
    const { right, up, back, distance } = this;
    const rx = right.x * x * s + up.x * y * s + back.x * c;
    const ry = right.y * x * s + up.y * y * s + back.y * c;
    const rz = right.z * x * s + up.z * y * s + back.z * c;
    const t = (distance * back.z - z) / Math.max(0.12, -rz);
    out.x = back.x * distance + rx * t;
    out.y = back.y * distance + ry * t;
    out.z = z;
    return out;
  }

  /* ── Moving around ────────────────────────────────────────────────────── */

  /** Two-finger scroll or mouse wheel: the grid moves with the fingers, in any direction. */
  scroll(dx: number, dy: number, now: number) {
    if (this.held) return;
    this.chosen = null;
    if (this.mode !== 'follow') {
      this.focusTarget.x = this.focus.x;
      this.focusTarget.y = this.focus.y;
      this.mode = 'follow';
    }
    const k = M.scroll / this.unit;
    this.focusTarget.x += dx * k;
    this.focusTarget.y -= dy * k;
    this.lastInput = now;
  }

  private hold(px: number, py: number) {
    const hit = this.planeHit(px, py, this.scratch);
    this.grab.x = this.focus.x + hit.x;
    this.grab.y = this.focus.y + hit.y;
    this.pointerX = px;
    this.pointerY = py;
    this.mode = 'anchor';
    this.focusV.x = this.focusV.y = 0;
  }

  dragStart(px: number, py: number) {
    this.hold(px, py);
    this.held = true;
    this.samples.length = 0;
  }

  dragMove(px: number, py: number) {
    this.chosen = null;
    this.pointerX = px;
    this.pointerY = py;
  }

  dragEnd(now: number) {
    if (!this.held) return;
    this.held = false;
    // Velocity over the last 80 ms of movement.
    const last = this.samples[this.samples.length - 1];
    const first = this.samples.find(s => last && last.t - s.t < 0.08);
    let vx = 0;
    let vy = 0;
    if (last && first && last.t - first.t > 0.012) {
      vx = (last.x - first.x) / (last.t - first.t);
      vy = (last.y - first.y) / (last.t - first.t);
    }
    const x = this.focus.x + vx * M.glide;
    const y = this.focus.y + vy * M.glide;
    this.lastInput = now;
    if (this.zoom > 1.6) {
      // Close up, a flick lands on a project rather than between two.
      this.flyTo(2, nearestProjectCell(x, y));
      this.focusV.x = vx;
      this.focusV.y = vy;
      return;
    }
    this.focusTarget.x = x;
    this.focusTarget.y = y;
    this.mode = 'glide';
  }

  /* ── Zoom: everything, a category, a project ──────────────────────────── */

  /** Pinch or mouse wheel: one gesture travels at most one level, however hard it is. */
  zoomBy(levels: number, px: number, py: number, now: number) {
    if (this.held) return;
    const quiet = now - this.lastZoom > 110;
    // Inertia fades; a clearly stronger push is a new gesture.
    const pushed = this.arrived && Math.abs(levels) > Math.abs(this.lastDelta) * 1.6 + 0.01;
    this.lastZoom = this.lastInput = now;
    this.lastDelta = levels;
    if (quiet || pushed) {
      this.base = Math.round(this.zoomTarget);
      this.arrived = false;
      this.heading = null;
    }
    if (this.arrived || !levels) return;

    const from = this.zoomTarget;
    const goal = clamp(levels > 0 ? Math.floor(from + 1e-6) + 1 : Math.ceil(from - 1e-6) - 1, 0, 2);
    if (goal === from) return;
    if (this.heading?.goal !== goal) {
      const hit = this.planeHit(px, py, this.scratch);
      this.heading = { goal, ...this.placeFor(goal, this.focus.x + hit.x, this.focus.y + hit.y, levels > 0) };
      if (this.mode !== 'fly') {
        this.focusTarget.x = this.focus.x;
        this.focusTarget.y = this.focus.y;
        this.mode = 'fly';
      }
    }
    // Carry the view toward whatever was under the pointer, so zoom and place arrive together.
    const next = levels > 0 ? Math.min(goal, from + levels) : Math.max(goal, from + levels);
    const share = (next - from) / (goal - from);
    this.focusTarget.x += (this.heading.x - this.focusTarget.x) * share;
    this.focusTarget.y += (this.heading.y - this.focusTarget.y) * share;
    this.zoomTarget = next;
    if (next === clamp(this.base + Math.sign(levels), 0, 2)) this.arrived = true;
  }

  /** Where to be at a level: the category or project closest to a point; coming out, the one we were in. */
  private placeFor(goal: number, x: number, y: number, inward = true) {
    const { focus } = this;
    if (goal === 0) return { x: focus.x, y: focus.y };
    if (goal === 2) {
      const cell = nearestProjectCell(x, y);
      this.chosen = categoryPlace(cell)?.category ?? null;
      return { x: cellX(cell.col), y: cellY(cell.row) - GALAXY.size.raise };
    }
    const place = categoryPlace(nearestProjectCell(inward ? x : focus.x, inward ? y : focus.y, true));
    if (!place) return { x: focus.x, y: focus.y };
    this.chosen = place.category;
    return { x: place.x, y: place.y };
  }

  pinchStart(px: number, py: number) {
    this.held = true;
    this.base = Math.round(this.zoomTarget);
    this.hold(px, py);
  }

  /** Two fingers on a touchscreen: zoom and move together. */
  pinch(levels: number, px: number, py: number, now: number) {
    // One level per gesture, like the trackpad.
    this.zoomTarget = clamp(this.zoomTarget + levels, Math.max(0, this.base - 1), Math.min(2, this.base + 1));
    this.pointerX = px;
    this.pointerY = py;
    this.lastInput = now;
  }

  pinchEnd() {
    this.held = false;
  }

  /** Once input goes quiet, come to rest on a level. */
  private settle() {
    const z = this.zoomTarget;
    if (Number.isInteger(z)) {
      // Moving around close up ends on a project, never between two.
      const to = this.mode === 'anchor' ? this.grab : this.focusTarget;
      if (z === 2 && this.mode !== 'fly') this.go(2, this.placeFor(2, to.x, to.y));
      else if (z !== 2 && this.mode === 'anchor') this.go(z as Level, this.placeFor(z, this.grab.x, this.grab.y));
      return;
    }
    const moved = z - this.base;
    const goal = Math.abs(moved) > M.commit ? (moved > 0 ? Math.ceil(z) : Math.floor(z)) : Math.round(z);
    const at = this.mode === 'anchor' ? this.grab : null;
    const { heading } = this;
    this.go(
      goal as Level,
      heading?.goal === goal ? heading : this.placeFor(goal, at?.x ?? this.focus.x, at?.y ?? this.focus.y, moved > 0)
    );
  }

  private go(level: Level, at: { x: number; y: number }) {
    this.focusTarget.x = at.x;
    this.focusTarget.y = at.y;
    this.zoomTarget = level;
    this.base = level;
    this.heading = null;
    this.held = false;
    this.mode = 'fly';
  }

  /** Fly to a level: around a cell, or around where the view is now. */
  flyTo(level: Level, cell?: Cell) {
    const { focus } = this;
    this.go(level, this.placeFor(level, cell ? cellX(cell.col) : focus.x, cell ? cellY(cell.row) : focus.y));
  }

  /** The category the view is in. */
  get category(): number | null {
    if (this.chosen !== null) return this.chosen;
    return categoryPlace(nearestProjectCell(this.focus.x, this.focus.y, true))?.category ?? null;
  }

  /** Move by whole cells (arrow keys). */
  nudge(cols: number, rows: number) {
    const from = this.mode === 'fly' ? this.focusTarget : this.focus;
    const cell = { col: Math.round(from.x / CELL_W) + cols, row: Math.round(-from.y / CELL_H) + rows };
    // One project at a time close up: step over the cells with names.
    if (this.level === 2) {
      for (let i = 0; i < 4 && contentAt(cell).kind !== 'project'; i++) {
        cell.col += cols;
        cell.row += rows;
      }
      this.flyTo(2, cell);
      return;
    }
    this.chosen = null;
    this.go(this.level, { x: cellX(cell.col), y: cellY(cell.row) });
  }

  get level(): Level {
    return clamp(Math.round(this.zoomTarget), 0, 2) as Level;
  }

  /** The cell at the centre of the view. */
  get centre(): Cell {
    return { col: Math.round(this.focus.x / CELL_W), row: Math.round(-this.focus.y / CELL_H) };
  }

  lean(x: number, y: number) {
    this.leanTX = x;
    this.leanTY = y;
  }

  /* ── One frame ────────────────────────────────────────────────────────── */

  step(now: number, dt: number) {
    if (!this.held && now - this.lastInput > M.settleMs) this.settle();

    const { right, up, back, eye, focus, focusV, focusTarget } = this;
    const fromX = focus.x;
    const fromY = focus.y;
    const fromD = this.distance;

    const zoomRate = this.mode === 'anchor' ? M.rate * 2.4 : M.rate;
    [this.zoom, this.zoomV] = spring(this.zoom, this.zoomV, this.zoomTarget, zoomRate, dt);
    if (Math.abs(this.zoom - this.zoomTarget) < 1e-4 && Math.abs(this.zoomV) < 1e-3) this.zoom = this.zoomTarget;
    // Distance is blended in log space, so zooming feels equally fast all the way in.
    const [d0, d1, d2] = this.distances;
    const z = this.zoom;
    this.distance = Math.exp(z < 1 ? lerp(Math.log(d0), Math.log(d1), z) : lerp(Math.log(d1), Math.log(d2), z - 1));

    const leanK = 1 - Math.exp(-dt * 4);
    this.leanX += (this.leanTX - this.leanX) * leanK;
    this.leanY += (this.leanTY - this.leanY) * leanK;
    const lean = GALAXY.lean;
    const pitch = this.leanY * lean;
    const yaw = this.leanX * lean;
    const sp = Math.sin(pitch);
    const cp = Math.cos(pitch);
    const sy = Math.sin(yaw);
    const cy = Math.cos(yaw);
    right.x = cy;
    right.y = 0;
    right.z = -sy;
    back.x = sy * cp;
    back.y = -sp;
    back.z = cy * cp;
    up.x = back.y * right.z - back.z * right.y;
    up.y = back.z * right.x - back.x * right.z;
    up.z = back.x * right.y - back.y * right.x;

    if (this.mode === 'anchor') {
      // Put the held point exactly under the pointer: no easing, so nothing trails behind the hand.
      const hit = this.planeHit(this.pointerX, this.pointerY, this.scratch);
      focus.x = this.grab.x - hit.x;
      focus.y = this.grab.y - hit.y;
      if (this.held) {
        this.samples.push({ t: now / 1000, x: focus.x, y: focus.y });
        if (this.samples.length > 24) this.samples.shift();
      }
    } else if (this.mode === 'fly') {
      [focus.x, focusV.x] = spring(focus.x, focusV.x, focusTarget.x, M.rate, dt);
      [focus.y, focusV.y] = spring(focus.y, focusV.y, focusTarget.y, M.rate, dt);
    } else {
      const rate = this.mode === 'follow' ? M.follow : 1 / M.glide;
      const k = 1 - Math.exp(-dt * rate);
      focus.x += (focusTarget.x - focus.x) * k;
      focus.y += (focusTarget.y - focus.y) * k;
      focusV.x = (focusTarget.x - focus.x) * rate;
      focusV.y = (focusTarget.y - focus.y) * rate;
    }

    eye.x = focus.x + back.x * this.distance;
    eye.y = focus.y + back.y * this.distance;
    eye.z = back.z * this.distance;

    const moved = (Math.hypot(focus.x - fromX, focus.y - fromY) + Math.abs(this.distance - fromD)) / this.distance;
    this.speed = dt > 0 ? moved / dt : 0;
  }

  private readonly scratch = vec();
}
