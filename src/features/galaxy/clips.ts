import * as THREE from 'three';
import { getProjectMedia } from '@/components/playground/grid-data';
import { GALAXY } from './config';

/**
 * A texture fed by a playing video. three's own VideoTexture re-uploads on every decoded frame of every clip; this one
 * uploads only when ClipPool says so. isVideoTexture keeps three on the texImage2D path that browsers copy on the GPU.
 */
class ClipTexture extends THREE.Texture {
  isVideoTexture = true;
  update() {}
}

export type Clip = {
  texture: ClipTexture;
  /** 0 while loading, 1 once a picture is on the GPU. */
  ready: boolean;
  playing: boolean;
};

type Internal = Clip & {
  video: HTMLVideoElement;
  poster: HTMLImageElement;
  attached: boolean;
  fresh: boolean; // a decoded frame is waiting to be uploaded
  uploadedAt: number;
  overdue: number;
  frameHandle: number;
};

/** One hidden player per project, decoded once and shared by whatever draws it. */
export class ClipPool {
  readonly clips: Clip[];
  private readonly items: Internal[];
  private readonly due: Internal[] = [];
  /** Average time one copy takes in this browser, ms. */
  cost = 0;
  private restUntil = 0;
  private disposed = false;
  uploads = 0;

  constructor(projectIds: number[], anisotropy: number, onPoster: (texture: THREE.Texture) => void) {
    this.items = projectIds.map(id => {
      const texture = new ClipTexture();
      texture.flipY = false;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = anisotropy;

      const video = document.createElement('video');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'none';
      video.width = 480;
      video.height = 376;
      video.disablePictureInPicture = true;

      const poster = new Image();
      const item: Internal = {
        texture,
        video,
        poster,
        ready: false,
        playing: false,
        attached: false,
        fresh: false,
        uploadedAt: 0,
        overdue: 0,
        frameHandle: 0,
      };
      poster.onload = () => {
        if (this.disposed || item.ready) return;
        texture.image = poster;
        texture.needsUpdate = true;
        item.ready = true;
        onPoster(texture);
      };
      poster.src = getProjectMedia(id)?.poster ?? '';
      return item;
    });
    this.clips = this.items;
    this.ids = projectIds;
  }

  private readonly ids: number[];

  private attach(item: Internal, index: number) {
    const media = getProjectMedia(this.ids[index]);
    if (!media) return;
    item.attached = true;
    // Set directly rather than with <source> tags: in WebKit, clips given as tags sat on their poster for many seconds.
    const { video } = item;
    const webm = video.canPlayType('video/webm; codecs="vp9"') !== '';
    if (webm)
      video.onerror = () => {
        video.onerror = null;
        video.src = media.mp4;
        if (item.playing) video.play().catch(() => {});
      };
    video.src = webm ? media.webm : media.mp4;
    if ('requestVideoFrameCallback' in item.video) {
      const onFrame = () => {
        item.fresh = true;
        item.frameHandle = item.video.requestVideoFrameCallback(onFrame);
      };
      item.frameHandle = item.video.requestVideoFrameCallback(onFrame);
    }
  }

  /** Play exactly these projects (indexes); pause the rest. */
  play(wanted: ReadonlySet<number>) {
    this.items.forEach((item, i) => {
      const on = wanted.has(i);
      if (on === item.playing) return;
      item.playing = on;
      if (on) {
        if (!item.attached) this.attach(item, i);
        // Refusals (low power mode, a pause that interrupts the start) are harmless: the poster stays.
        item.video.play().catch(() => {});
      } else item.video.pause();
    });
  }

  /**
   * Give clips their next picture, the most overdue first. Copying one to the GPU is nearly free in Chrome but takes
   * Safari about a millisecond of waiting, now and then many, so the pool times itself: where copies are expensive it
   * does fewer, most of them near the middle of the screen, and fewest while the grid is moving.
   * centrality: 0 in the middle of the screen, 1 at its corners, more when off screen.
   */
  upload(now: number, moving: boolean, renderer: THREE.WebGLRenderer, centrality: (index: number) => number) {
    const { uploadsPerFrame, costlyMs, costly } = GALAXY.clips;
    const slow = this.cost > costlyMs;
    const pace = moving ? costly.moving : costly.still;
    const max = slow ? pace.perFrame : uploadsPerFrame;
    // After one that stalled, leave the next few frames to the movement.
    if (slow && now < this.restUntil) return;

    const due = this.due;
    due.length = 0;
    this.items.forEach((item, i) => {
      if (!item.playing || item.video.readyState < 2) return;
      const age = now - item.uploadedAt;
      if (!('requestVideoFrameCallback' in item.video) && age > 33) item.fresh = true;
      const far = centrality(i);
      if (!item.fresh || far > 1.3) return;
      const every = slow ? pace.middleMs + (pace.edgeMs - pace.middleMs) * Math.min(1, far) : 0;
      if (age < every) return;
      item.overdue = age / (every || 33);
      due.push(item);
    });
    due.sort((a, b) => b.overdue - a.overdue);

    for (const item of due.slice(0, max)) {
      const { texture, video } = item;
      if (texture.image !== video) texture.image = video;
      texture.needsUpdate = true;
      const start = performance.now();
      renderer.initTexture(texture);
      const took = performance.now() - start;
      this.cost += (Math.min(took, 4) - this.cost) * 0.05;
      item.fresh = false;
      item.ready = true;
      item.uploadedAt = now;
      this.uploads++;
      if (took > costly.stallMs) {
        this.restUntil = now + costly.restMs;
        return;
      }
    }
  }

  dispose() {
    this.disposed = true;
    for (const { video, texture, poster, frameHandle } of this.items) {
      poster.onload = null;
      if (frameHandle) video.cancelVideoFrameCallback(frameHandle);
      video.onerror = null;
      video.pause();
      video.removeAttribute('src');
      video.load(); // releases the decoder
      texture.dispose();
    }
  }
}
