import { bayer } from "./noise";

/** A grid of palette slots. (0, 0) in art space sits at (ox, oy). */
export class PixelCanvas {
  readonly px: Uint8Array;
  constructor(readonly w: number, readonly h: number, readonly ox = 0, readonly oy = 0) {
    this.px = new Uint8Array(w * h);
  }

  /** The same pixels, seen from another origin. */
  view(dx: number, dy: number): PixelCanvas {
    return Object.assign(Object.create(PixelCanvas.prototype), { w: this.w, h: this.h, px: this.px, ox: this.ox + dx, oy: this.oy + dy }) as PixelCanvas;
  }

  get(x: number, y: number): number {
    x += this.ox;
    y += this.oy;
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.px[y * this.w + x];
  }

  set(x: number, y: number, slot: number): void {
    x += this.ox;
    y += this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.px[y * this.w + x] = slot;
  }

  each(fn: (x: number, y: number, slot: number) => number): void {
    const src = this.px.slice();
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) this.px[y * this.w + x] = fn(x - this.ox, y - this.oy, src[y * this.w + x]);
  }

  /** Replaces pixels that share no colour with any neighbour by the most common neighbour. */
  removeOrphans(): this {
    const src = this.px.slice();
    const { w, h } = this;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = src[y * w + x];
        const seen = new Map<number, number>();
        let same = false;
        for (let dy = -1; dy <= 1 && !same; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = x + dx;
            const ny = y + dy;
            const n = nx < 0 || ny < 0 || nx >= w || ny >= h ? 0 : src[ny * w + nx];
            if (n === c) {
              same = true;
              break;
            }
            if (!dx || !dy) seen.set(n, (seen.get(n) ?? 0) + 1);
          }
        if (same) continue;
        let best = c;
        let count = 0;
        for (const [slot, k] of seen)
          if (k > count) {
            best = slot;
            count = k;
          }
        this.px[y * w + x] = best;
      }
    return this;
  }
}

export interface Glow {
  x: number;
  y: number;
  r: number;
}

export interface Sprite {
  key: string;
  /** Tiles along x and y. */
  footprint: [number, number];
  /** Frames share one size and origin. */
  frames: PixelCanvas[];
  /** 1 where the ground is in shadow. */
  shadow?: PixelCanvas;
  glows?: Glow[];
  /** Plays the frames at this rate. Without it they follow the wind. */
  fps?: number;
  /** How many of the frames show it standing still. The rest are its walk. */
  idle?: number;
}

/** Screen offset of a shadow per pixel of height. */
export const SHADOW_DIR = [0.85, 0.22] as const;

/** Bakes a shadow whose rim is dithered; `inside` returns a signed depth in pixels, > 0 in shadow. */
export function bakeShadow(w: number, h: number, ox: number, oy: number, inside: (x: number, y: number) => number) {
  const c = new PixelCanvas(w, h, ox, oy);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (inside(x - ox, y - oy) > (bayer(x - ox, y - oy) - 0.5) * 3) c.px[y * w + x] = 1;
  return c;
}
