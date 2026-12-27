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

/** A light that burst in the sky: it opens, hangs, and falls apart. */
export function burst(variant: number): Sprite {
  const hues = [[R.lamp[2], R.lamp[1], R.lacquer[3]], [R.sakura[5], R.sakura[4], R.sakura[2]], [R.water[5], R.water[4], R.water[2]], [R.lamp[2], R.foliage[4], R.foliage[2]], [R.plaster[3], R.lamp[2], R.sakura[3]]][variant % 5];
  const frames = Array.from({ length: 8 }, (_, f) => {
    const c = new PixelCanvas(75, 75, 37, 37);
    const r = [4, 12, 20, 26, 30, 32, 33, 33][f];
    if (!f) c.set(37 - 37, 37 - 37, R.plaster[3]);
    for (let ring = 0; ring < 3; ring++) {
      const many = [22, 14, 7][ring];
      for (let i = 0; i < many; i++) {
        const a = (i / many) * Math.PI * 2 + ring * 0.4 + variant;
        const far = r * [1, 0.66, 0.33][ring] * (0.92 + hash(i, ring, 7) * 0.12);
        if (f > 4 && hash(i, ring, f) < (f - 4) * 0.27) continue;
        const [x, y] = [37 + Math.cos(a) * far, 37 + Math.sin(a) * far * 0.94 + (f > 3 ? (f - 3) ** 1.6 * 0.7 : 0)];
        c.set(Math.round(x) - 37, Math.round(y) - 37, hues[f > 5 ? 2 : (ring + (f > 2 ? 1 : 0)) % 3]);
        // A tail points back to the middle.
        if (f > 0 && f < 6) c.set(Math.round(x - Math.cos(a) * 2) - 37, Math.round(y - Math.sin(a) * 2) - 37, hues[2]);
      }
    }
    return c;
  });
  return { key: "fx.burst", footprint: [1, 1], frames };
}

/** Paper lantern, wisp light, sun lamp or jellyfish that floats up into the night. */
export function skyLantern(variant: number): Sprite {
  const [glow, warm, rim] = [[R.lamp[2], R.lamp[1], R.lacquer[2]], [R.water[5], R.sakura[4], R.tile[1]], [R.plaster[3], R.lamp[2], R.sakura[3]], [R.water[5], R.sakura[4], R.water[2]]][variant % 4];
  const rows = variant % 4 === 3 ? ["..rrr..", ".rgggr.", "rgggggr", "rwgggwr", ".w.w.w.", ".w...w.", "...w..."] : [".rrrrr.", "rgggggr", "rgggggr", "rwgggwr", ".rwgwr.", ".rwwwr.", "..www.."];
  const frames = [0, 1].map((f) => {
    const c = new PixelCanvas(7, 9, 3, 8);
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && c.set(x - 3, y + (y > 3 && f && variant % 4 === 3 ? 1 : 0) - 8, ch === "g" ? glow : ch === "w" ? warm : rim)));
    return c;
  });
  return { key: "fx.skylantern", footprint: [1, 1], frames };
}

/** What drifts through the air at a festival: petals, paper in three colours, mana, falling stars, bubbles. */
export function bits(variant: number): Sprite {
  const inks: Record<string, number>[] = [
    { a: R.sakura[5], b: R.sakura[3] }, { a: R.lacquer[3], b: R.lacquer[2] }, { a: R.lamp[2], b: R.lamp[1] }, { a: R.water[5], b: R.water[3] },
    { a: R.water[5], b: R.sakura[4] }, { a: R.plaster[3], b: R.lamp[2] }, { a: R.plaster[3], b: R.water[4] },
  ];
  const shapes = variant < 4 ? [["ab.", ".b."], ["aab", "..."], ["a..", "ab."], [".a.", ".b."]] : variant === 4 ? [[".a.", "aba", ".a."], [".b.", "bab", ".b."]] : variant === 5 ? [["....b", "...b.", "aab..", "aa..."], ["....b", "..bb.", "aab..", ".a..."]] : [[".bb.", "ba.b", "b..b", ".bb."], [".bb.", "b.ab", "b..b", ".bb."]];
  const frames = shapes.map((rows) => {
    const c = new PixelCanvas(5, 4);
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && c.set(x, y, inks[variant % 7][ch])));
    return c;
  });
  return { key: "fx.bits", footprint: [1, 1], frames };
}

/** Parcel with a ribbon that somebody left on the road. */
export function gift(variant: number): Sprite {
  const [a, b, d] = [[R.lacquer[3], R.lacquer[2], R.lamp[2]], [R.water[4], R.water[3], R.plaster[3]], [R.sakura[4], R.sakura[2], R.plaster[3]], [R.foliage[4], R.foliage[3], R.lamp[2]]][variant % 4];
  const rows = ["..y.y...", "...y....", ".aayaab.", "aaayaabb", "yyyyyyyy", "aaayaabb", "aaayaabb", ".aayaab."];
  const frames = [0, 1, 2, 1].map((lift, f) => {
    const c = new PixelCanvas(14, 16, 7, 14);
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && c.set(x + 3 - 7, y + 7 - lift - 14, ch === "y" ? d : ch === "a" ? a : b)));
    for (const [x, y] of [[1, 6], [12, 4], [6, 1], [11, 12]]) if ((x + y + f) % 3 === 0) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) c.set(x + i - 7, y + j - 14, R.lamp[2]);
    return c;
  });
  return { key: "fx.gift", footprint: [1, 1], frames };
}
