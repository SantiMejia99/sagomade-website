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
  frameHandle: number;
};

/** One hidden player per project, decoded once and shared by whatever draws it. */
export class ClipPool {
  readonly clips: Clip[];
  private readonly items: Internal[];
  private readonly order: number[];
  private disposed = false;
  uploads = 0;

  constructor(projectIds: number[], anisotropy: number) {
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
        frameHandle: 0,
      };
      poster.onload = () => {
        if (this.disposed || item.ready) return;
        texture.image = poster;
        texture.needsUpdate = true;
        item.ready = true;
      };
      poster.src = getProjectMedia(id)?.poster ?? '';
      return item;
    });
    this.clips = this.items;
    this.ids = projectIds;
    this.order = projectIds.map((_, i) => i);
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

  /** Mark the clips whose picture should be refreshed this frame: the most overdue first, within a fixed budget. */
  upload(now: number, sizeOf: (index: number) => number) {
    const { uploadsPerFrame, largePx, smallIntervalMs } = GALAXY.clips;
    this.order.sort((a, b) => this.items[a].uploadedAt - this.items[b].uploadedAt);
    let left: number = uploadsPerFrame;
    for (const i of this.order) {
      if (!left) return;
      const item = this.items[i];
      if (!item.playing || item.video.readyState < 2) continue;
      const age = now - item.uploadedAt;
      if (!('requestVideoFrameCallback' in item.video) && age > 33) item.fresh = true;
      if (!item.fresh || (sizeOf(i) < largePx && age < smallIntervalMs)) continue;
      if (item.texture.image !== item.video) item.texture.image = item.video;
      item.texture.needsUpdate = true;
      item.fresh = false;
      item.ready = true;
      item.uploadedAt = now;
      this.uploads++;
      left--;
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
