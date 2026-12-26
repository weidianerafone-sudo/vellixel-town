import { PixelCanvas } from "./canvas";

export const TILE_W = 32;
export const TILE_H = 16;
export const LEVEL_H = 14;
/** World units along one tile edge; one unit moves one pixel across and half a pixel down. */
export const UNIT = 16;

export type Paint = (u: number, v: number) => number;

/**
 * Paints axis-aligned planes of a building in 2:1 projection.
 * x runs down-right, y runs down-left, z runs up. Call in back-to-front order.
 */
export class IsoPainter {
  constructor(readonly c: PixelCanvas, readonly mirror = false) {}

  plot(sx: number, sy: number, slot: number): void {
    if (slot) this.c.set(this.mirror ? -1 - sx : sx, sy, slot);
  }

  /** Vertical plane at fixed y. `paint` gets x and z. */
  planeY(y: number, x0: number, x1: number, z0: number, z1: number, paint: Paint): void {
    for (let x = x0; x < x1; x++)
      for (let z = z0; z < z1; z++) this.plot(x - y, Math.floor((x + y) / 2) - z - 1, paint(x, z));
  }

  /** Vertical plane at fixed x. `paint` gets y and z. */
  planeX(x: number, y0: number, y1: number, z0: number, z1: number, paint: Paint): void {
    for (let y = y0; y < y1; y++)
      for (let z = z0; z < z1; z++) this.plot(x - y - 1, Math.floor((x + y) / 2) - z - 1, paint(y, z));
  }

  /** Horizontal plane. `paint` gets x and y. */
  top(z: number, x0: number, x1: number, y0: number, y1: number, paint: Paint): void {
    for (let sx = x0 - y1; sx < x1 - y0; sx++)
      for (let sy = Math.floor((x0 + y0) / 2) - 1; sy <= (x1 + y1) / 2; sy++) {
        const a = sx + 0.5;
        const s = 2 * sy + 1;
        const x = (a + s) / 2;
        const y = (s - a) / 2;
        if (x >= x0 && x < x1 && y >= y0 && y < y1) this.plot(sx, sy - z, paint(Math.floor(x), Math.floor(y)));
      }
  }

  /** `faces` are slots for the top, the plane facing +y and the plane facing +x. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, faces: [number, number, number]): void {
    this.top(z1, x0, x1, y0, y1, () => faces[0]);
    this.planeY(y1, x0, x1, z0, z1, () => faces[1]);
    this.planeX(x1, y0, y1, z0, z1, () => faces[2]);
  }

  /** Slope running along x whose height is a function of y. `paint` gets x and the distance down the slope. */
  slope(x0: number, x1: number, y0: number, y1: number, z: (y: number) => number, paint: Paint): void {
    for (let sx = x0 - y1; sx < x1 - y0; sx++) {
      let last = -Infinity;
      let run = 0;
      for (let y = y0; y <= y1; y += 0.25) {
        run += Math.hypot(0.25, z(y) - z(Math.max(y0, y - 0.25)));
        const x = sx + y;
        if (x < x0 || x >= x1) continue;
        const sy = Math.floor((Math.floor(x) + y) / 2 - z(y));
        const from = last === -Infinity ? sy : last + 1;
        for (let p = from; p <= sy; p++) this.plot(sx, p, paint(Math.floor(x), run));
        last = Math.max(last, sy);
      }
    }
  }
}
