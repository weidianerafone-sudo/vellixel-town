import { bakeShadow, PixelCanvas, SHADOW_DIR, type Sprite } from "../canvas";
import { paintClumps, type Clump } from "../leaves";
import { hash, rng } from "../noise";
import { R } from "../palette";

const blob = (w: number, h: number, ox: number, oy: number, list: [x: number, y: number, rx: number, ry: number][]) =>
  bakeShadow(w, h, ox, oy, (x, y) => Math.max(...list.map(([a, b, rx, ry]) => (1 - Math.hypot((x - a) / rx, (y - b) / ry)) * ry)));

/** Where a clump of leaves at height -y throws its shadow. */
const cast = (k: Clump, squash = 0.6): [number, number, number, number] => [
  k.x - k.y * SHADOW_DIR[0] * 0.55,
  -k.y * SHADOW_DIR[1] * 0.7,
  k.rx,
  Math.max(3, k.ry * squash),
];

function trunk(c: PixelCanvas, points: [number, number, number][], sway: (y: number) => number): void {
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay, aw] = points[i];
    const [bx, by, bw] = points[i + 1];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      const w = Math.max(1, Math.round(aw + (bw - aw) * t));
      const y = Math.round(ay + (by - ay) * t);
      const x = Math.round(ax + (bx - ax) * t - w / 2) + sway(y);
      for (let k = 0; k < w; k++) c.set(x + k, y, R.bark[w === 1 ? 1 : k / (w - 1) < 0.3 ? 3 : k / (w - 1) < 0.7 ? 2 : 1]);
    }
  }
}

/** Garden pine: a trained trunk that carries flat pads of needles. */
export function pine(variant: number): Sprite {
  const r = rng(2100 + variant * 71);
  const side = variant % 2 ? -1 : 1;
  const j = (n: number) => (r() - 0.5) * 2 * n;
  const spine: [number, number, number][] = [[0, 0, 7], [6 * side, -14, 6], [-3 * side, -28, 5], [5 * side, -42, 3], [1 * side, -52, 2]];
  const pads: Clump[] = [
    { x: 20 * side + j(2), y: -24 + j(1), rx: 14, ry: 5 },
    { x: -19 * side + j(2), y: -34 + j(1), rx: 15, ry: 5.5 },
    { x: 19 * side + j(2), y: -43 + j(1), rx: 14, ry: 5.5 },
    { x: -9 * side + j(2), y: -50 + j(1), rx: 13, ry: 5 },
    { x: 3 * side, y: -58 + j(1), rx: 13, ry: 6 },
  ];
  const joints = [1, 2, 3, 3, 4];
  const frames = [0, 1, 2].map((f) => {
    const c = new PixelCanvas(76, 74, 38, 68);
    const sway = (y: number) => Math.round((f * Math.max(0, -y - 22)) / 50);
    pads.forEach((p, i) => trunk(c, [[spine[joints[i]][0], spine[joints[i]][1], 2], [p.x, p.y + 2, 1]], sway));
    trunk(c, spine, sway);
    pads.forEach((p, i) =>
      paintClumps(c, [p, { x: p.x + 5, y: p.y - 3, rx: p.rx * 0.6, ry: p.ry * 0.8 }], { ramp: R.foliage, seed: 30 + variant * 90 + i * 7, cell: [2.6, 2], crown: { x: p.x, y: p.y, rx: p.rx, ry: p.ry * 1.6 }, jitter: 0.3 }, (k) => sway(k.y)),
    );
    return c.removeOrphans();
  });
  return { key: "tree.pine", footprint: [1, 1], frames, shadow: blob(110, 44, 30, 14, [[2, 0, 9, 4], ...pads.map((p) => cast(p, 0.9))]) };
}

export function bamboo(variant: number): Sprite {
  const r = rng(2300 + variant * 67);
  const canes = Array.from({ length: 8 }, (_, i) => ({ x: Math.round(((i * 5) % 8) * 3.4 - 12 + r() * 2), y: Math.round((i % 4) * 2.4 - 4), h: 46 + r() * 22, lean: (r() - 0.5) * 9, light: r() > 0.45 })).sort((a, b) => a.y - b.y);
  const frames = [0, 1, 2, 3].map((f) => {
    const c = new PixelCanvas(60, 86, 28, 78);
    for (const k of canes) {
      const at = (t: number) => Math.round(k.x + k.lean * t * t + f * t * t * 2.6);
      for (let i = 0; i < k.h; i++) {
        const x = at(i / k.h);
        const node = i % 9 === 8;
        c.set(x, k.y - i, node ? R.crop[2] : k.light ? R.crop[1] : R.crop[0]);
        c.set(x + 1, k.y - i, node ? R.foliage[3] : R.foliage[2]);
      }
      for (let i = 0; i < 17; i++) {
        const t = 0.34 + hash(i, k.x, 5 + variant) * 0.68;
        const side = hash(i, k.x, 9) > 0.5 ? 1 : -1;
        const x = at(t) + side * Math.floor(1 + hash(i, k.x, 8) * 4);
        const y = Math.round(k.y - t * k.h + hash(i, k.x, 6) * 3);
        const s = R.foliage[Math.min(4, 2 + Math.floor(hash(i, k.x, 7) * 2.4) + (side < 0 ? 0 : -1))];
        for (let q = 0; q < 4; q++) c.set(x + side * q, y + (q >> 1), s);
        c.set(x + side, y + 1, R.foliage[1]);
      }
    }
    return c;
  });
  return { key: "tree.bamboo", footprint: [1, 1], frames, shadow: blob(90, 34, 24, 12, [[2, 0, 15, 6], [16, 5, 18, 7], [32, 9, 17, 6]]) };
}

export function ginkgo(variant: number): Sprite {
  const r = rng(2500 + variant * 59);
  const clumps: Clump[] = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const reach = 19 * Math.sin(Math.PI * (0.24 + t * 0.7));
    clumps.push({ x: -reach * 0.5 + (r() - 0.5) * 4, y: -20 - t * 46, rx: reach * 0.75 + 3, ry: 8.5 }, { x: reach * 0.5 + (r() - 0.5) * 4, y: -22 - t * 46, rx: reach * 0.72 + 3, ry: 8 });
  }
  const crown: Clump = { x: 0, y: -44, rx: 22, ry: 34 };
  const frames = [0, 1, 2].map((f) => {
    const c = new PixelCanvas(68, 88, 33, 82);
    const sway = (y: number) => Math.round((f * Math.max(0, -y - 18)) / 50);
    trunk(c, [[0, 0, 7], [0, -26, 5], [0, -60, 2]], sway);
    paintClumps(c, clumps, { ramp: [R.foliage[1], R.crop[0], R.crop[0], R.crop[1], R.crop[1], R.crop[2]], seed: 700 + variant * 41, cell: [3, 2.4], crown, jitter: 0.3, bias: -0.02 }, (k) => sway(k.y));
    return c.removeOrphans();
  });
  return { key: "tree.ginkgo", footprint: [1, 1], frames, shadow: blob(110, 40, 22, 12, [[0, 0, 9, 4], ...clumps.map((k) => cast(k, 0.8))]) };
}

export function willow(variant: number): Sprite {
  const r = rng(2700 + variant * 53);
  const crown: Clump = { x: 0, y: -50, rx: 30, ry: 15 };
  const clumps: Clump[] = [[-14, -52, 15, 9], [14, -52, 15, 9], [0, -58, 17, 9], [0, -48, 18, 9]].map(([x, y, rx, ry]) => ({ x, y, rx, ry }));
  const strands = Array.from({ length: 84 }, () => {
    const a = (r() - 0.5) * 2;
    return { x: a * 29, y: -56 + Math.abs(a) * 9 + r() * 5, h: 17 + r() * 25 - Math.abs(a) * 5, tone: Math.floor(r() * 2.8), near: r() };
  }).sort((a, b) => a.near - b.near);
  const frames = [0, 1, 2, 3].map((f) => {
    const c = new PixelCanvas(84, 76, 40, 70);
    trunk(c, [[0, 0, 8], [-3, -20, 6], [2, -44, 4]], () => 0);
    trunk(c, [[-2, -26, 3], [-14, -46, 2]], () => 0);
    trunk(c, [[-1, -28, 3], [14, -46, 2]], () => 0);
    paintClumps(c, clumps, { ramp: R.foliage, seed: 800 + variant * 37, cell: [2.8, 3], crown, jitter: 0.26 });
    for (const s of strands)
      for (let i = 0; i < s.h; i++) {
        const t = i / s.h;
        const x = Math.round(s.x + f * t * t * 3.4 + Math.sin(t * 5 + s.x) * 0.7);
        const step = 2 + s.tone - (s.x > 12 ? 1 : 0);
        c.set(x, Math.round(s.y + i), R.foliage[Math.max(1, Math.min(4, step - (i % 5 === 4 ? 1 : 0)))]);
      }
    return c;
  });
  return { key: "tree.willow", footprint: [1, 1], frames, shadow: blob(116, 44, 32, 14, [[0, 0, 9, 4], [18, 6, 32, 13]]) };
}

/** Shrubs in bloom: a clipped mound with flowers over it. */
export function shrub(kind: "azalea" | "hydrangea" | "camellia", variant: number): Sprite {
  const r = rng(2900 + variant * 47 + kind.length * 911);
  const wide = 11 + r() * 2;
  const clumps: Clump[] = [{ x: 0, y: -10, rx: wide * 0.8, ry: 7 }, { x: -wide * 0.5, y: -6, rx: wide * 0.65, ry: 6 }, { x: wide * 0.5, y: -6, rx: wide * 0.65, ry: 6 }, { x: 0, y: -4, rx: wide * 0.8, ry: 5 }];
  const bloom = kind === "azalea" ? [R.lacquer[1], R.lacquer[2], R.lacquer[3]] : kind === "camellia" ? [R.plaster[1], R.plaster[2], R.plaster[3]] : [R.tile[2], R.tile[3], R.tile[4]];
  const heads = Array.from({ length: kind === "hydrangea" ? 9 : 24 }, () => {
    const a = r() * Math.PI * 2;
    const q = Math.sqrt(r());
    return { x: Math.round(Math.cos(a) * q * wide), y: Math.round(-8 + Math.sin(a) * q * 7) };
  }).sort((a, b) => a.y - b.y);
  const frames = [0, 1].map((f) => {
    const c = new PixelCanvas(42, 26, 20, 21);
    paintClumps(c, clumps, { ramp: R.foliage, seed: 900 + variant * 29, cell: [3, 2.2], crown: { x: 0, y: -8, rx: wide * 1.2, ry: 10 } }, (k) => (f && k.y < -8 ? 1 : 0));
    c.removeOrphans();
    for (const h of heads) {
      const x = h.x + (f && h.y < -10 ? 1 : 0);
      const big = kind === "hydrangea" ? 2 : 1;
      for (let y = -big; y <= big - 1; y++)
        for (let q = -big; q <= big; q++) {
          if (Math.abs(q) + Math.abs(y + 0.5) > big + 0.6 || !c.get(x + q, h.y + y)) continue;
          c.set(x + q, h.y + y, bloom[q + y < -big + 1 ? 2 : q > 0 && y >= 0 ? 0 : 1]);
        }
    }
    return c;
  });
  return { key: `nature.${kind}`, footprint: [1, 1], frames, shadow: blob(50, 20, 20, 8, [[5, 1, wide + 6, 6]]) };
}

type Stem = "iris" | "lily" | "pampas" | "reeds" | "sunflower" | "lavender";

/** Tall single stems in a loose stand. */
export function stems(kind: Stem, variant: number): Sprite {
  const r = rng(3100 + variant * 43 + kind.length * 313 + kind.charCodeAt(0));
  const tall = { iris: 11, lily: 10, pampas: 22, reeds: 18, sunflower: 24, lavender: 9 }[kind];
  const count = { iris: 8, lily: 7, pampas: 11, reeds: 12, sunflower: 5, lavender: 14 }[kind];
  const list = Array.from({ length: count }, (_, i) => ({ x: Math.round(((i * 0.618) % 1) * 24 - 12), y: Math.round(r() * 8 - 4), h: Math.round(tall * (0.75 + r() * 0.4)), lean: (r() - 0.5) * 4 })).sort((a, b) => a.y - b.y);
  const frames = [0, 1, 2, 3].map((f) => {
    const c = new PixelCanvas(44, tall + 22, 20, tall + 14);
    for (const s of list) {
      const at = (t: number) => Math.round(s.x + s.lean * t + f * t * t * (tall / 9));
      for (let i = 0; i < s.h; i++) c.set(at(i / s.h), s.y - i, kind === "pampas" ? R.sand[i > s.h * 0.5 ? 2 : 0] : R.foliage[i < 2 ? 1 : i % 5 > 2 ? 3 : 2]);
      if (kind === "iris" || kind === "reeds") for (let i = 0; i < s.h * 0.7; i++) c.set(s.x + 2 + Math.round((i * i) / 60), s.y - i, R.foliage[i > 4 ? 3 : 2]);
      const x = at(1);
      const y = s.y - s.h;
      const put = (dx: number, dy: number, slot: number) => c.set(x + dx, y + dy, slot);
      if (kind === "iris") {
        for (const [a, b, q] of [[0, -2, 1], [-1, -1, 1], [0, -1, 2], [1, -1, 1], [-2, 0, 0], [0, 0, 3], [2, 0, 0], [-1, 1, 0], [1, 1, 0]]) put(a, b, q === 3 ? R.lamp[2] : [R.sakura[1], R.tile[3], R.tile[4]][q]);
      } else if (kind === "lily") {
        for (const [a, b] of [[-3, -1], [-2, -2], [-2, 0], [-1, -1], [0, -2], [0, 0], [1, -1], [2, -2], [2, 0], [3, -1], [0, -3]]) put(a, b, R.lacquer[b < -1 ? 3 : 2]);
      } else if (kind === "pampas") {
        for (let i = 0; i < 9; i++) for (let w = 0; w <= (i > 1 && i < 7 ? 1 : 0); w++) put(w + Math.round(((9 - i) * (s.lean + f)) / 12), i - 6, w ? R.sand[3] : R.sand[4]);
      } else if (kind === "reeds") {
        for (let i = 0; i < 5; i++) for (let w = 0; w < 2; w++) put(w, i, R.bark[w ? 2 : 3]);
      } else if (kind === "lavender") {
        for (let i = 0; i < 4; i++) put(i % 2, i - 1, R.sakura[i % 2 ? 1 : 2]);
      } else {
        for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, b) < 3.4) put(a, b, Math.hypot(a, b) < 1.7 ? R.bark[a < 0 ? 2 : 1] : b + a < 0 ? R.lamp[2] : R.lamp[1]);
        for (const side of [-1, 1]) for (let q = 1; q < 5; q++) c.set(at(0.5) + side * q, s.y - Math.round(s.h * 0.5) + (q >> 1), R.foliage[side < 0 ? 4 : 3]);
      }
    }
    return c;
  });
  return { key: `nature.${kind}`, footprint: [1, 1], frames, shadow: blob(50, 18, 18, 8, [[4, 1, 17, 5]]) };
}

/** Pads and one open flower, for ponds. */
export function lotus(variant: number): Sprite {
  const r = rng(3300 + variant * 31);
  const pads = Array.from({ length: 5 }, (_, i) => ({ x: Math.round(Math.cos(i * 2.4) * (3 + i * 2.2)), y: Math.round(Math.sin(i * 2.4) * (2 + i)), r: 5 + r() * 2 })).sort((a, b) => a.y - b.y);
  const c = new PixelCanvas(40, 30, 20, 18);
  for (const p of pads)
    for (let y = -4; y <= 4; y++)
      for (let x = -8; x <= 8; x++) {
        const d = Math.hypot(x, y * 2) / p.r;
        if (d > 1 || (x > 0 && Math.abs(y) < 1)) continue;
        c.set(p.x + x, p.y + y, d > 0.82 && y > 0 ? R.foliage[1] : R.foliage[x + y < -1 ? 4 : 3]);
      }
  const f = pads[variant % 5];
  for (const [x, y, s] of [[-3, -2, 3], [3, -2, 2], [-2, -3, 4], [2, -3, 3], [0, -5, 5], [-1, -4, 5], [1, -4, 4], [0, -3, 4], [-2, -1, 3], [2, -1, 2], [0, -2, 5], [-1, -2, 4], [1, -2, 3], [0, -1, 3], [-1, -1, 3], [1, -1, 2]]) c.set(f.x + x, f.y + y, [R.lacquer[1], R.lacquer[1], R.lacquer[2], R.lacquer[3], R.plaster[2], R.plaster[3]][s]);
  return { key: "nature.lotus", footprint: [1, 1], frames: [c] };
}

export function stump(variant: number): Sprite {
  const c = new PixelCanvas(30, 24, 14, 17);
  for (let z = 0; z < 8; z++)
    for (let y = -4; y <= 4; y++)
      for (let x = -8; x <= 8; x++) {
        const w = 7 + (z < 2 ? 1.4 - z * 0.5 : 0);
        const d = Math.hypot(x, y * 2) / w;
        if (d > 1) continue;
        const ring = Math.floor(d * 4);
        c.set(x, y - z, z === 7 ? (d > 0.86 ? R.bark[2] : ring % 2 ? R.wood[2] : R.wood[3]) : R.bark[x < -3 ? 3 : x < 3 ? 2 : 1]);
      }
  for (const [x, y] of variant % 2 ? [[-5, -3], [-4, -4]] : [[4, -2], [5, -3]]) {
    for (let q = -1; q <= 2; q++) c.set(x + q, y, R.sand[4]);
    c.set(x, y + 1, R.plaster[1]);
  }
  return { key: "nature.stump", footprint: [1, 1], frames: [c], shadow: blob(40, 18, 14, 8, [[4, 1, 13, 5]]) };
}

/** Mossy boulders, two tiles wide. */
export function boulder(variant: number): Sprite {
  const r = rng(3500 + variant * 23);
  const c = new PixelCanvas(76, 60, 38, 30);
  const clumps: Clump[] = [{ x: -6, y: 6, rx: 20, ry: 20 + r() * 4 }, { x: 15, y: 13, rx: 13, ry: 12 }, { x: -20, y: 16, rx: 10, ry: 8 }];
  paintClumps(c, clumps, { ramp: R.stone, seed: 990 + variant * 17, cell: [9, 7], crown: { x: -2, y: 8, rx: 26, ry: 22 }, smooth: true, jitter: 0.1, bias: 0.03 });
  c.each((x, y, s) => (y > 23 + (hash(x >> 2, 0, variant) > 0.5 ? 1 : 0) ? 0 : s));
  c.each((x, y, s) => (s >= R.stone[3] && s <= R.stone[4] && hash(Math.floor((x + y * 0.5) / 6), Math.floor(y / 4), variant + 60) > 0.62 ? (s === R.stone[4] ? R.foliage[4] : R.foliage[3]) : s));
  c.removeOrphans();
  c.each((x, y, s) => (s && !c.get(x, y + 1) ? R.stone[0] : s));
  return { key: "nature.boulder", footprint: [2, 2], frames: [c], shadow: blob(100, 40, 36, 2, [[4, 19, 34, 11], [20, 23, 22, 8]]) };
}

/** Rows of leaves for a kitchen garden. */
export function vegetables(variant: number): Sprite {
  const c = new PixelCanvas(76, 56, 38, 12);
  const head = variant % 3;
  for (let y = 1; y < 31; y++)
    for (let x = 1; x < 31; x++) {
      const row = y % 8;
      c.set(x - y, Math.floor((x + y) / 2), row < 2 ? R.earth[0] : row < 5 ? R.earth[2] : R.earth[1]);
    }
  for (let y = 4; y < 31; y += 8)
    for (let x = 4; x < 31; x += 7) {
      const [px, py] = [x - y, Math.floor((x + y) / 2)];
      for (const [a, b, s] of [[-3, -1, 3], [-2, -2, 4], [-1, -3, 4], [0, -2, 3], [1, -3, 3], [2, -2, 2], [3, -1, 2], [-2, -1, 3], [-1, -1, 2], [0, -1, 2], [1, -1, 2], [2, -1, 1], [0, 0, 1], [-1, 0, 1], [1, 0, 1], [0, -3, 4]]) c.set(px + a, py + b, R.foliage[s]);
      if (head === 1) for (const [a, b] of [[0, -1], [1, -1], [0, 0], [1, 0]]) c.set(px + a, py + b, R.lacquer[a + b < 1 ? 3 : 2]);
      if (head === 2) for (const [a, b] of [[-1, 0], [0, 0], [1, 0], [0, 1]]) c.set(px + a, py + b, R.plaster[b ? 1 : 3]);
    }
  return { key: "nature.vegetables", footprint: [2, 2], frames: [c] };
}
