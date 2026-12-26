import { bakeShadow, PixelCanvas, SHADOW_DIR, type Sprite } from "../canvas";
import { paintClumps, type Clump } from "../leaves";
import { rng } from "../noise";
import { R } from "../palette";

const W = 96;
const H = 88;
const OX = 48;
const OY = 82;

interface Limb {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  w0: number;
  w1: number;
  bend: number;
}

function limb(c: PixelCanvas, l: Limb, sway: (y: number) => number): void {
  const steps = Math.ceil(Math.hypot(l.x1 - l.x0, l.y1 - l.y0) * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = l.x0 + (l.x1 - l.x0) * t + Math.sin(t * Math.PI) * l.bend;
    const y = Math.round(l.y0 + (l.y1 - l.y0) * t);
    const w = Math.max(1, Math.round(l.w0 + (l.w1 - l.w0) * t));
    const left = Math.round(x - w / 2) + sway(y);
    for (let k = 0; k < w; k++) {
      const f = w === 1 ? 0.5 : k / (w - 1);
      const s = w === 1 ? 1 : f < 0.25 ? 3 : f < 0.6 ? 2 : f < 0.85 ? 1 : 0;
      c.set(left + k, y, R.bark[s]);
    }
  }
}

export function sakura(variant: number, opts: { bare?: boolean; maple?: boolean } = {}): Sprite {
  const r = rng((opts.maple ? 5101 : 101) + variant * 977);
  const j = (n: number) => (r() - 0.5) * 2 * n;
  const lean = variant % 2 ? -1 : 1;

  const crown: Clump = { x: 0, y: -47, rx: 42, ry: 27 };
  const spec: [number, number, number, number][] = [
    [-1, -66, 16, 11],
    [-17, -59, 15, 12],
    [15, -60, 16, 12],
    [-29, -47, 14, 11],
    [29, -48, 14, 11],
    [-2, -54, 17, 13],
    [-17, -46, 15, 12],
    [16, -46, 16, 12],
    [0, -40, 17, 11],
    [-31, -37, 13, 9],
    [32, -37, 12, 9],
    [-15, -34, 13, 9],
    [16, -34, 14, 9],
  ];
  const clumps: Clump[] = spec.map(([x, y, rx, ry]) => ({
    x: (x + j(3)) * lean,
    y: y + j(2),
    rx: rx + j(1.5),
    ry: ry + j(1),
  }));

  const trunk: Limb[] = [
    { x0: 0, y0: 0, x1: 1 * lean, y1: -22, w0: 8, w1: 5, bend: -3 * lean },
    { x0: 1 * lean, y0: -20, x1: -19 * lean, y1: -44, w0: 4, w1: 2, bend: -3 * lean },
    { x0: 1 * lean, y0: -23, x1: 18 * lean, y1: -46, w0: 4, w1: 2, bend: 3 * lean },
    { x0: 1 * lean, y0: -24, x1: 0, y1: -56, w0: 4, w1: 1, bend: 2 * lean },
    { x0: 9 * lean, y0: -36, x1: 29 * lean, y1: -44, w0: 2, w1: 1, bend: 0 },
    { x0: -9 * lean, y0: -33, x1: -28 * lean, y1: -41, w0: 2, w1: 1, bend: 0 },
  ];
  const twigs: Limb[] = clumps.map((k) => ({
    x0: k.x * 0.55,
    y0: k.y * 0.72 - 8,
    x1: k.x,
    y1: k.y - k.ry * 0.5,
    w0: 1,
    w1: 1,
    bend: j(3),
  }));

  const frames = [0, 1, 2, 3].map((f) => {
    const c = new PixelCanvas(W, H, OX, OY);
    const sway = (y: number) => Math.round((f * Math.max(0, -y - 18)) / 46);
    for (const l of trunk) limb(c, l, sway);
    if (opts.bare) {
      for (const l of twigs) limb(c, l, sway);
      return c;
    }
    paintClumps(c, clumps, { ramp: opts.maple ? R.maple : R.sakura, seed: 5 + variant * 131, cell: [3.4, 2.6], crown, bias: -0.06, jitter: 0.3 }, (k) => sway(k.y));
    c.removeOrphans();
    // Root flare and contact line.
    c.set(-4, 0, R.bark[2]);
    c.set(4, 0, R.bark[0]);
    c.set(5, 0, R.bark[0]);
    return c;
  });

  const blobs = (opts.bare ? [] : clumps).map((k) => ({
    x: k.x + -k.y * SHADOW_DIR[0] * 0.55,
    y: -k.y * SHADOW_DIR[1] * 0.75,
    rx: k.rx,
    ry: k.ry * 0.62,
  }));
  const shadow = bakeShadow(120, 52, 38, 16, (x, y) => {
    let depth = 2.4 - Math.abs(y - x * 0.3) - (x < 0 || x > 34 ? 99 : 0);
    for (const b of blobs) depth = Math.max(depth, (1 - Math.hypot((x - b.x) / b.rx, (y - b.y) / b.ry)) * b.ry);
    return depth;
  });
  return { key: opts.bare ? "tree.sakura.bare" : opts.maple ? "tree.maple" : "tree.sakura", footprint: [1, 1], frames, shadow };
}
