import { bakeShadow, PixelCanvas, type Sprite } from "../canvas";
import { paintClumps, type Clump } from "../leaves";
import { hash, rng } from "../noise";
import { R } from "../palette";

/** Grass tuft: each blade is a curve whose tip moves with the wind frame. */
export function tuft(variant: number): Sprite {
  const r = rng(700 + variant * 53);
  const blades = Array.from({ length: 4 + (variant % 3) }, (_, i, ) => ({
    x: i * 2 - 4 + Math.round(r()),
    h: 3 + Math.floor(r() * 4),
    lean: Math.round((r() - 0.5) * 2),
    light: r() > 0.5,
  }));
  // Variants 0-2 sit on shaded turf, 3-5 on sunlit turf.
  const tone = variant < 3 ? 1 : 2;
  const frames = [0, 1, 2, 3].map((f) => {
    const c = new PixelCanvas(17, 9, 8, 8);
    for (const b of blades)
      for (let k = 0; k < b.h; k++) {
        const t = k / b.h;
        const x = b.x + Math.round((b.lean + f) * t * t * 1.3);
        c.set(x, -k, k >= b.h - 2 ? R.grass[tone + (b.light || f > 1 ? 2 : 1)] : R.grass[tone + (b.light ? 1 : 0)]);
      }
    return c;
  });
  return { key: "ground.tuft", footprint: [1, 1], frames };
}

const HEADS = [
  [R.plaster[3], R.plaster[2]],
  [R.lacquer[3], R.lacquer[2]],
  [R.lamp[2], R.lamp[1]],
] as const;

export function flowers(variant: number): Sprite {
  const r = rng(900 + variant * 71);
  const [light, dark] = HEADS[variant % HEADS.length];
  const stems = Array.from({ length: 6 }, (_, i) => ({
    x: Math.round((i % 3) * 6 - 7 + r() * 4),
    y: Math.round((i < 3 ? -3 : 2) + (r() - 0.5) * 3),
    h: 4 + Math.floor(r() * 3),
  })).sort((a, b) => a.y - b.y);
  const frames = [0, 1, 2, 3].map((f) => {
    const c = new PixelCanvas(26, 16, 12, 12);
    for (const s of stems) {
      const dx = Math.round(f * 0.5);
      for (let k = 0; k < s.h; k++) c.set(s.x + (k > s.h / 2 ? dx : 0), s.y - k, R.foliage[k < 2 ? 1 : 2]);
      c.set(s.x + 1, s.y - 1, R.foliage[3]);
      const y = s.y - s.h;
      c.set(s.x + dx, y, light);
      c.set(s.x + dx + 1, y, light);
      c.set(s.x + dx, y + 1, light);
      c.set(s.x + dx + 1, y + 1, dark);
    }
    return c;
  });
  return { key: "nature.flowers", footprint: [1, 1], frames };
}

export function rock(variant: number): Sprite {
  const r = rng(300 + variant * 37);
  const big = variant % 3 !== 2;
  const clumps: Clump[] = big
    ? [{ x: 0, y: -6, rx: 12 + r() * 3, ry: 9 + r() * 2 }, { x: 9, y: -2, rx: 6, ry: 5 }]
    : [{ x: 3, y: -7, rx: 8, ry: 7 }, { x: -6, y: -4, rx: 7, ry: 5 }, { x: 5, y: -2, rx: 6, ry: 4 }];
  const c = new PixelCanvas(44, 32, 21, 24);
  paintClumps(c, clumps, {
    ramp: R.stone,
    seed: 40 + variant * 19,
    cell: [6.5, 5],
    crown: { x: 0, y: -5, rx: 16, ry: 11 },
    smooth: true,
    jitter: 0.12,
    bias: 0.04,
  });
  c.each((x, y, s) => (y > 1 + (hash(x >> 2, 0, variant) > 0.5 ? 1 : 0) ? 0 : s));
  // Moss settles on the lit upper faces in a few patches.
  c.each((x, y, s) => {
    if (s < R.stone[2]) return s;
    const m = hash(Math.floor((x + y * 0.5) / 5), Math.floor(y / 3), variant + 80);
    return m > (big ? 0.74 : 0.88) ? (s >= R.stone[4] ? R.grass[4] : s === R.stone[3] ? R.grass[3] : R.grass[2]) : s;
  });
  c.removeOrphans();
  c.each((x, y, s) => (s && !c.get(x, y + 1) ? R.stone[0] : s));
  const w = big ? 15 : 12;
  const shadow = bakeShadow(56, 24, 20, 10, (x, y) => (1 - Math.hypot((x - 7) / (w + 4), (y - 1) / 6.5)) * 6);
  return { key: "nature.rock", footprint: [1, 1], frames: [c], shadow };
}

/** One petal through a four-step tumble. */
export function petal(): Sprite {
  const shapes = [["ab", ".b"], ["aab"], ["a.", "ab"], [".a", ".b"]];
  const frames = shapes.map((rows) => {
    const c = new PixelCanvas(3, 2);
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && c.set(x, y, R.sakura[ch === "a" ? 5 : 3])));
    return c;
  });
  return { key: "fx.petal", footprint: [1, 1], frames };
}
