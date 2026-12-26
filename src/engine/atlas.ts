import { BufferImageSource, Rectangle, Texture } from "pixi.js";
import type { PixelCanvas } from "../art/canvas";

export function dataTexture(data: Uint8Array, width: number, height: number, repeat = false, format: "rgba8unorm" | "rg8unorm" = "rgba8unorm"): Texture {
  return new Texture({
    source: new BufferImageSource({
      resource: data,
      width,
      height,
      format,
      // Shadow and glow texels carry data at zero alpha, so nothing may multiply them.
      alphaMode: "premultiplied-alpha",
      scaleMode: "nearest",
      addressMode: repeat ? "repeat" : "clamp-to-edge",
      autoGarbageCollect: false,
    }),
  });
}

interface Entry {
  w: number;
  h: number;
  write: (put: (x: number, y: number, r: number, g: number, b: number, a: number) => void) => void;
  frame: Rectangle;
}

const PAD = 1;
/** A page with more than this could grow taller than the 4096 texels that every phone can hold. */
export const PAGE = 2048 * 2400;

/** Packs sprite data into one texture on shelves, tallest first. */
export class AtlasBuilder {
  private entries: Entry[] = [];
  /** Texels taken so far. */
  area = 0;

  private add(w: number, h: number, write: Entry["write"]): Rectangle {
    const frame = new Rectangle(0, 0, w, h);
    this.entries.push({ w, h, write, frame });
    this.area += (w + PAD) * (h + PAD);
    return frame;
  }

  solid(c: PixelCanvas): Rectangle {
    return this.add(c.w, c.h, (put) => {
      for (let i = 0; i < c.px.length; i++) if (c.px[i]) put(i % c.w, Math.floor(i / c.w), c.px[i], 0, 0, 255);
    });
  }

  shadow(c: PixelCanvas): Rectangle {
    return this.add(c.w, c.h, (put) => {
      for (let i = 0; i < c.px.length; i++) if (c.px[i]) put(i % c.w, Math.floor(i / c.w), 0, 90, 0, 0);
    });
  }

  glow(r: number): Rectangle {
    return this.add(r * 2, r * 2, (put) => {
      for (let y = 0; y < r * 2; y++)
        for (let x = 0; x < r * 2; x++) {
          const v = 1 - Math.hypot(x - r + 0.5, y - r + 0.5) / r;
          if (v > 0) put(x, y, 0, 0, Math.round(Math.min(1, v * 1.5) * 255), 0);
        }
    });
  }

  build(): { texture: Texture; slice: (r: Rectangle) => Texture } {
    const pad = PAD;
    const { area } = this;
    const widest = this.entries.reduce((m, e) => Math.max(m, e.w), 0) + pad * 2;
    // Late additions are single sprites, so their page stays small.
    const W = [128, 256, 512, 1024].find((s) => s >= widest && s * s > area * 1.3) ?? 2048;
    let x = pad;
    let y = pad;
    let shelf = 0;
    for (const e of [...this.entries].sort((a, b) => b.h - a.h)) {
      if (x + e.w + pad > W) {
        x = pad;
        y += shelf + pad;
        shelf = 0;
      }
      e.frame.x = x;
      e.frame.y = y;
      x += e.w + pad;
      shelf = Math.max(shelf, e.h);
    }
    const H = y + shelf + pad;
    const data = new Uint8Array(W * H * 4);
    for (const e of this.entries)
      e.write((px, py, r, g, b, a) => {
        const i = ((e.frame.y + py) * W + e.frame.x + px) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = a;
      });
    const texture = dataTexture(data, W, H);
    return { texture, slice: (frame) => new Texture({ source: texture.source, frame }) };
  }
}
