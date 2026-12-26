import { PixelCanvas } from "./canvas";
import { hash } from "./noise";

export interface Clump {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

interface Options {
  ramp: number[];
  seed: number;
  cell: [number, number];
  /** Crown centre and radii, for the light across the whole mass. */
  crown: Clump;
  /** 0 cuts the edge along leaf cells, 1 along a smooth outline. */
  smooth?: boolean;
  jitter?: number;
  bias?: number;
}

/** Rasterises clumps back to front. Every leaf cell gets a single colour from its clump's normal. */
export function paintClumps(c: PixelCanvas, clumps: Clump[], o: Options, shift: (k: Clump) => number = () => 0): void {
  const [cw, ch] = o.cell;
  clumps.forEach((k, index) => {
    const dx = shift(k);
    const seed = o.seed + index * 31;
    const pad = 3;
    for (let ly = -Math.ceil(k.ry) - pad; ly <= k.ry + pad; ly++)
      for (let lx = -Math.ceil(k.rx) - pad; lx <= k.rx + pad; lx++) {
        const gx = Math.floor(lx / cw);
        const gy = Math.floor(ly / ch);
        let best = Infinity;
        let px = 0;
        let py = 0;
        let id = 0;
        for (let j = gy - 1; j <= gy + 1; j++)
          for (let i = gx - 1; i <= gx + 1; i++) {
            const qx = (i + 0.15 + hash(i, j, seed) * 0.7) * cw;
            const qy = (j + 0.15 + hash(i, j, seed + 7) * 0.7) * ch;
            const d = ((lx - qx) / cw) ** 2 + ((ly - qy) / ch) ** 2;
            if (d < best) {
              best = d;
              px = qx;
              py = qy;
              id = hash(i, j, seed + 13);
            }
          }
        const nx = px / k.rx;
        const ny = py / k.ry;
        const rr = nx * nx + ny * ny;
        const edge = o.smooth ? (lx / k.rx) ** 2 + (ly / k.ry) ** 2 : rr - (id - 0.5) * 0.24;
        if (edge > 1) continue;
        const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, rr)));
        const gxn = (k.x + px - o.crown.x) / o.crown.rx;
        const gyn = (k.y + py - o.crown.y) / o.crown.ry;
        const light =
          0.44 + (o.bias ?? 0) - 0.3 * nx - 0.4 * ny + 0.08 * nz - 0.17 * gxn - 0.17 * gyn + (id - 0.5) * (o.jitter ?? 0.24);
        const s = Math.max(0, Math.min(o.ramp.length - 1, Math.floor(light * o.ramp.length)));
        c.set(Math.round(k.x) + lx + dx, Math.round(k.y) + ly, o.ramp[s]);
      }
  });
}
