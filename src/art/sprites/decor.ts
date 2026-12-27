import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import { Pen, piece, type PieceOptions } from "../piece";
import { masonry } from "./buildings";

type Make = (variant: number, mirror: boolean) => Sprite;
const make = (key: string, o: Omit<PieceOptions, "key" | "mirror" | "draw">, draw: (p: Pen, frame: number, variant: number) => void): Make => (variant, mirror) =>
  piece({ ...o, key, mirror, draw: (p, f) => draw(p, f, variant) });

const ball = (r: number) => (t: number) => r * Math.sqrt(Math.max(0.08, 1 - (t * 2 - 1) ** 2));
const lantern = (p: Pen, x: number, y: number, z: number, r = 2.4, h = 9, red = false) =>
  p.turn(x, y, z, z + h, (t) => (t < 0.12 || t > 0.88 ? r * 0.6 : r), PAPER_LIT, 1.4, (t, f) => (t < 0.12 || t > 0.88 ? R.bark[0] : red ? (Math.floor(t * h) % 3 ? (f < 0.2 ? R.lacquer[3] : R.lacquer[2]) : R.lacquer[1]) : 0));

export const teaBench = make("decor.bench", { size: [2, 1], height: 16 }, (p) => {
  for (const [x, y] of [[4, 4], [26, 4], [4, 11], [26, 11]]) p.box(x, y, 0, x + 2, y + 2, 6, R.bark, 2);
  p.box(2, 3, 6, 30, 14, 8, R.wood, 2);
  p.box(6, 3, 8, 26, 14, 9, R.lacquer, 2);
  p.iso.planeY(14, 6, 26, 4, 9, () => R.lacquer[p.mirror ? 1 : 2]);
  p.turn(14, 8, 9, 12, () => 1.3, R.tile, 3);
  p.turn(19, 8, 9, 11, () => 1.2, R.foliage, 3);
});

export const parasol = make("decor.parasol", { size: [1, 1], height: 42 }, (p) => {
  p.cast(-10, -10, 28, 10, 10, 34);
  p.turn(0, 0, 0, 3, () => 3, R.stone, 3);
  p.turn(0, 0, 3, 38, () => 0.7, R.wood, 2);
  for (let i = 0; i < 10; i++) {
    const r = 13 * (1 - i / 10) + 0.8;
    p.turn(0, 0, 28 + i, 29 + i, () => r, R.lacquer, 2, (_t, f) => (i === 0 ? R.lacquer[1] : Math.abs(((f + 1) * 4) % 1 - 0.5) < 0.09 ? R.lacquer[1] : i === 4 ? R.plaster[3] : f < -0.2 ? R.lacquer[3] : R.lacquer[2]));
  }
  p.turn(0, 0, 38, 41, () => 1, R.wood, 2);
});

export const well = make("decor.well", { size: [1, 1], height: 42 }, (p) => {
  p.box(-7, -7, 0, 7, 7, 10, R.stone, 3, masonry(5));
  p.iso.top(10, -5, 5, -5, 5, (x, y) => (x + y < -4 ? R.stone[0] : R.water[0]));
  for (const x of [-6, 5]) p.post(x, 0, 10, 28, R.wood, 2);
  p.box(-6, -1, 24, 6, 1, 26, R.wood, 1);
  p.line([0, 0, 24], [0, 0, 16], R.sand[2]);
  p.turn(0, 0, 13, 17, () => 2, R.wood, 2);
  p.gable(-10, 11, -8, 9, 27, 8, "board");
});

const fence = (key: string, draw: (p: Pen, v: number) => void) => make(key, { size: [1, 1], height: 22, room: 4 }, (p, _f, v) => draw(p, v));
export const bambooFence = fence("decor.fence", (p) => {
  for (const x of [-7, 0, 7]) p.post(x, 0, 0, 14, R.crop, 1);
  for (const z of [4, 10]) p.box(-8, 1, z, 8, 2, z + 2, R.crop, 1, (f, a) => (f !== "top" && (a + 64) % 7 === 0 ? R.bark[1] : 0));
});
export const plankFence = fence("decor.planks", (p) => {
  p.box(-8, -1, 0, 8, 1, 14, R.wood, 1, (f, a, z) => (f === "top" ? 0 : (a + 64) % 4 === 0 ? R.wood[0] : z === 13 ? R.wood[2] : 0));
  p.box(-8, -2, 14, 8, 2, 16, R.bark, 2);
});
export const redFence = fence("decor.redfence", (p) => {
  for (const x of [-7, 1]) p.box(x, -1, 0, x + 2, 1, 14, R.lacquer, 2);
  for (const z of [5, 10]) p.box(-8, -1, z, 8, 1, z + 2, R.lacquer, 2);
  for (const x of [-7, 1]) p.box(x, -1, 14, x + 2, 1, 16, R.tile, 2);
});
export const stoneWall = fence("decor.wall", (p) => p.box(-8, -4, 0, 8, 4, 12, R.stone, 3, masonry(6)));
export const plasterWall = fence("decor.plaster", (p) => {
  p.box(-8, -3, 0, 8, 3, 5, R.stone, 3, masonry(5));
  p.box(-8, -2, 5, 8, 2, 15, R.plaster, 3);
  p.field(-8, 8, -5, 6, (_x, y) => 19 - Math.abs(y) * 0.8, 2, (x, y, d) => (d ? R.tile[0] : Math.abs(y) < 1 ? R.tile[4] : (x + 65) % 5 === 0 ? R.tile[1] : R.tile[2]));
});
/** Bank of earth against high water: a stone foot on both sides and grass on top. Two designs: turf, and sandbags. */
export const dike = (v: number, mirror: boolean): Sprite =>
  piece({
    key: "decor.dike", size: [1, 1], height: 18, mirror,
    draw: (p) => {
      p.field(-8, 8, -8, 8, (_x, y) => Math.min(11, 2.5 + (8 - Math.abs(y + 0.5)) * 2.1), 3, (x, y, down) => {
        const [a, q] = [Math.abs(y + 0.5), hash((x + 64) >> 1, (y + 64) >> 1, 17 + v)];
        const lit = y < 0 === !mirror ? 0 : 1;
        if (v && a < 5.5) return (x + (y & 4 ? 4 : 0) + 64) % 8 === 0 || (y + 64) % 4 === 0 ? R.sand[1] : R.sand[3 - lit];
        if (a > 5) return q > 0.72 || (x + 64) % 5 === 0 ? R.stone[1] : R.stone[3 - lit];
        return down > 1 ? R.earth[1] : R.foliage[(q > 0.7 ? 3 : 2) + (a < 3 && !lit ? 1 : 0)];
      });
      p.cast(-8, -6, 0, 8, 6, 6);
      p.cast(-8, -3, 6, 8, 3, 11);
    },
  });
export const hedge = fence("decor.hedge", (p) =>
  p.box(-8, -4, 0, 8, 4, 12, R.foliage, 2, (f, a, z) => {
    const q = hash((a + 64) >> 1, (z + 64) >> 1, 31);
    return R.foliage[Math.max(0, Math.min(4, (f === "top" ? 3 : f === "left" ? 2 : 1) + (q > 0.72 ? 1 : q < 0.24 ? -1 : 0)))];
  }),
);

/** Arched bridge. Both ends rest on the ground, so it can cross two tiles of water. */
export const redBridge = make("decor.bridge", { size: [5, 2], height: 40 }, (p) => {
  const arch = (x: number) => 2 + 13 * Math.sin((Math.max(0, Math.min(80, x)) / 80) * Math.PI);
  const rail = (y: number) => {
    for (let x = 1; x < 80; x++) {
      const z = Math.round(arch(x));
      if (x % 13 < 2) p.box(x, y, z, x + 1, y + 2, z + 12, R.lacquer, 2);
      p.box(x, y, z + 5, x + 1, y + 1, z + 6, R.lacquer, 1);
      p.box(x, y, z + 9, x + 1, y + 2, z + 11, R.lacquer, 2);
      if (x % 13 === 0) p.box(x, y, z + 12, x + 2, y + 2, z + 14, R.tile, 2);
    }
  };
  for (const x of [26, 52]) p.box(x, 5, 0, x + 3, 27, Math.round(arch(x)) - 2, R.lacquer, 1);
  for (let x = 0; x < 80; x += 8) p.cast(x, 4, arch(x + 4) - 4, x + 8, 28, arch(x + 4));
  rail(3);
  p.field(0, 80, 4, 28, (x) => arch(x), 4, (x, _y, d) => (d ? R.lacquer[d > 2 ? 0 : 1] : x % 4 === 0 ? R.wood[1] : R.wood[2]));
  rail(27);
});

export const plankBridge = make("decor.plankbridge", { size: [4, 1], height: 8, flat: true }, (p) => {
  for (const x of [8, 30, 52]) p.box(x, 2, 0, x + 2, 14, 3, R.bark, 1);
  p.box(0, 2, 3, 64, 14, 5, R.wood, 2, (f, a, z) => (f === "top" ? (a % 6 === 0 ? R.wood[0] : hash(a / 6 | 0, z >> 3, 33) > 0.6 ? R.wood[2] : 0) : 0));
});

const wave = (f: number, x: number, k = 1) => Math.round(Math.sin(x * 0.5 - f * 1.5) * f * 0.5 * k);

export const banner = make("decor.banner", { size: [1, 1], height: 50, frames: 4 }, (p, f, v) => {
  const ramp = [R.tile, R.lacquer, R.foliage, R.wood][v % 4];
  p.turn(0, 0, 0, 2, () => 2.4, R.stone, 3);
  p.post(0, 0, 2, 48, R.bark, 2);
  p.box(0, -1, 45, 11, 0, 46, R.bark, 2);
  for (let x = 2; x < 11; x++)
    for (let z = 12; z < 45; z++) {
      const q = 45 - z;
      const mark = (q > 5 && q < 12 && Math.hypot(x - 6, q - 8.5) < 2.8) || (q > 14 && q < 30 && q % 5 < 3 && x > 3 && x < 9 && (x + q) % 4 !== 0);
      p.dot(x, 0, z + wave(f, x + q * 0.2, x / 9), mark ? R.plaster[3] : ramp[q < 2 ? 1 : x < 4 ? 3 : 2]);
    }
});

export const koinobori = make("decor.koinobori", { size: [1, 1], height: 76, room: 26, frames: 4 }, (p, f) => {
  p.turn(0, 0, 0, 3, () => 3, R.stone, 3);
  p.post(0, 0, 3, 72, R.wood, 2);
  p.turn(0, 0, 71, 75, ball(2.4), R.lamp, 1.5);
  [R.tile, R.lacquer, R.wood].forEach((ramp, i) => {
    const long = 26 - i * 4;
    const z0 = 62 - i * 14;
    const [sx, sy] = p.at(1, 0, z0);
    for (let x = 0; x < long; x++) {
      const t = x / long;
      // Hangs when calm and streams out level in a gust.
      const drop = Math.round(t * (3 - f) * 6 + Math.sin(t * 7 - f * 1.7) * f * 0.6);
      const h = t < 0.1 ? 3 : t > 0.86 ? 2 + (t - 0.86) * 18 : 4.4 - t * 2;
      const ax = Math.round(x * (0.5 + f * 0.17));
      for (let y = -Math.round(h); y <= Math.round(h); y++) {
        if (t > 0.88 && Math.abs(y) < (t - 0.88) * 14) continue;
        const eye = x > 3 && x < 7 && y > -4 && y < 0;
        const scale = (x + (y & 1) * 2) % 4 === 0;
        p.c.set(sx + 2 + ax, sy + drop + y, x < 2 ? R.plaster[3] : eye ? (x === 5 && y === -2 ? R.tile[0] : R.plaster[3]) : y > h - 1.5 ? R.plaster[2] : ramp[scale ? 1 : y < -1 ? 3 : 2]);
      }
    }
  });
});

export const jizo = make("decor.jizo", { size: [1, 1], height: 26 }, (p, _f, v) => {
  p.box(-6, -6, 0, 6, 6, 4, R.stone, 3);
  p.turn(0, 0, 4, 14, (t) => 4.4 - t * 1.4, R.stone, 3);
  p.turn(0, 0, 13, 21, ball(3.3), R.stone, 3.2);
  const [x, y] = p.at(0, 0, 18);
  for (const d of [-2, 1]) p.c.set(x + d, y + 1, R.stone[0]);
  const bib = v % 2 ? R.foliage : R.lacquer;
  for (let j = 0; j < 4; j++) for (let i = -3 + (j >> 1); i <= 3 - (j >> 1); i++) p.c.set(x + i, y + 5 + j, bib[i < 0 ? 3 : 2]);
  if (v < 2) p.turn(0, 0, 20, 24, (t) => 3 * (1 - t * 0.7), bib, 2);
});

export const kitsune = make("decor.kitsune", { size: [1, 1], height: 32 }, (p) => {
  p.box(-6, -6, 0, 6, 6, 9, R.stone, 3, masonry(5));
  const S = [
    "..#...#.....", "..##.##.....", "..#####.....", ".##o#o##....", ".#######..##", "..####w..###", "...###...###", "..rrrrr.####", "..#rrr#.###.", "..#####.###.", ".#######.##.", ".#######.##.", ".########...", ".##.####....", ".##.###.....", ".##.###.....", ".##.####....",
  ];
  const [x, y] = p.at(0, 0, 9);
  S.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === ".") return;
    const px = p.mirror ? 5 - i : i - 6;
    const lit = px < -1 ? 3 : px < 2 ? 2 : 1;
    p.c.set(x + px, y - 16 + j, ch === "o" ? R.bark[0] : ch === "r" ? R.lacquer[lit > 2 ? 3 : 2] : R.plaster[lit]);
  }));
  p.cast(-3, -3, 9, 3, 3, 24);
});

export const buddha = make("decor.buddha", { size: [2, 2], height: 62 }, (p) => {
  p.box(3, 3, 0, 29, 29, 7, R.stone, 3, masonry());
  p.turn(16, 16, 7, 11, (t) => 11 - t, R.tile, 3);
  p.turn(17, 17, 11, 19, (t) => 12 - t * 2.4, R.foliage, 2.6);
  p.turn(16, 16, 18, 36, (t) => 9 - t * t * 4.4, R.foliage, 2.6, (t, f) => (Math.abs(f + t * 0.8 - 0.3) < 0.07 ? R.foliage[1] : 0));
  p.turn(16, 16, 35, 49, ball(5), R.foliage, 2.8, (t) => (t > 0.7 ? R.foliage[1] : 0));
  p.turn(16, 16, 48, 52, () => 1.7, R.foliage, 1.4);
  const [x, y] = p.at(16, 16, 42);
  for (const d of [-3, -2, 1, 2]) p.c.set(x + d, y + 1, R.foliage[0]);
  p.c.set(x, y - 1, R.lamp[1]);
  for (const d of [-1, 0]) p.c.set(x + d, y + 5, R.foliage[1]);
  const [hx, hy] = p.at(20, 20, 17);
  for (let i = -5; i <= 5; i++) p.c.set(hx + i, hy + (Math.abs(i) > 3 ? -1 : 0), R.foliage[4]);
});

export const offering = make("decor.offering", { size: [1, 1], height: 16 }, (p) =>
  p.box(-7, -5, 0, 7, 5, 11, R.wood, 2, (f, a, z) => (f === "top" ? (a % 3 === 0 ? R.bark[0] : 0) : z > 8 || z < 2 ? R.bark[2] : Math.abs(a) < 3 && z > 3 && z < 8 ? R.lamp[1] : 0)));

export const basin = make("decor.basin", { size: [2, 2], height: 46 }, (p) => {
  p.box(1, 1, 0, 31, 31, 2, R.stone, 3);
  for (const [x, y] of [[4, 4], [28, 4]]) p.post(x, y, 2, 28, R.wood, 2);
  p.box(8, 10, 2, 25, 22, 11, R.stone, 3);
  p.iso.top(11, 10, 23, 12, 20, (x, y) => (y === 12 || x === 10 ? R.stone[1] : (x + y) % 7 ? R.water[4] : R.water[5]));
  for (const x of [12, 16, 20]) p.box(x, 10, 12, x + 1, 22, 13, R.crop, 1);
  for (const [x, y] of [[4, 28], [28, 28]]) p.post(x, y, 2, 28, R.wood, 2);
  p.gable(-1, 33, -1, 33, 28, 13, "bark");
});

export const ema = make("decor.ema", { size: [2, 1], height: 30 }, (p) => {
  for (const x of [3, 28]) p.post(x, 8, 0, 22, R.wood, 2);
  for (const z of [9, 17]) p.box(2, 8, z, 30, 9, z + 1, R.wood, 1);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 4; i++) {
      const x = 5 + i * 6;
      const z = 4 + row * 8;
      p.box(x, 9, z, x + 5, 10, z + 5, R.wood, 3, (f, a, q) => (f !== "top" && (a + q) % 3 === 0 && q > z && q < z + 4 ? R.bark[1] : 0));
      p.dot(x + 2, 10, z + 5, R.lacquer[2]);
    }
  p.gable(0, 32, 3, 14, 22, 5, "board");
});

export const shishi = make("decor.shishi", { size: [1, 1], height: 26, frames: 12, fps: 4 }, (p, f) => {
  p.turn(-3, 5, 0, 6, (t) => 5.4 - t, R.stone, 3);
  p.iso.top(6, -6, 1, 2, 9, (x, y) => (Math.hypot(x + 3, y - 5) < 3.4 ? R.water[f % 3 ? 4 : 5] : 0));
  p.post(4, -3, 0, 20, R.bark, 2);
  p.box(4, -4, 18, 6, 4, 20, R.crop, 1);
  const tip = f > 9 ? 1 : 0;
  p.line([3, -5, tip ? 14 : 7], [1, 6, tip ? 7 : 13], R.crop[1]);
  p.line([3, -5, tip ? 13 : 6], [1, 6, tip ? 6 : 12], R.crop[0]);
  if (!tip) for (let z = 14; z < 18; z++) p.dot(4, 4, z, z % 2 ? R.water[5] : R.water[4]);
  else for (let z = 5; z < 8; z++) p.dot(0, 6, z, R.water[5]);
  for (const [x, y] of [[-7, -2], [7, 6]]) p.turn(x, y, 0, 3, () => 2, R.stone, 2);
});

export const cart = make("decor.cart", { size: [2, 1], height: 26 }, (p, _f, v) => {
  const wheel = (y: number) => {
    for (let a = 0; a < 60; a++) for (const q of [6, 5]) p.dot(16 + Math.cos((a / 60) * 6.283) * q, y, 6 + Math.sin((a / 60) * 6.283) * q, R.bark[q === 6 ? 1 : 2]);
    for (let q = -5; q <= 5; q++) (p.dot(16 + q, y, 6, R.bark[2]), p.dot(16, y, 6 + q, R.bark[2]));
  };
  wheel(2);
  p.box(4, 3, 7, 28, 13, 9, R.wood, 2);
  if (v % 2) for (const [x, y] of [[9, 6], [17, 6], [9, 11], [17, 11], [13, 8]]) p.turn(x, y, x === 13 ? 14 : 9, x === 13 ? 19 : 14, ball(3.6), R.sand, 3);
  else for (let i = 0; i < 11; i++) p.turn(6 + ((i * 7) % 21), 5 + ((i * 5) % 7), 9 + (i >> 3) * 3, 14 + (i >> 3) * 3, ball(2.4), i % 3 ? R.lacquer : R.lamp, 2);
  p.box(4, 12, 9, 28, 13, 12, R.wood, 2);
  p.box(27, 3, 9, 28, 13, 12, R.wood, 2);
  wheel(14);
  p.line([4, 5, 8], [-6, 5, 2], R.wood[2]);
  p.line([4, 12, 8], [-6, 12, 2], R.wood[3]);
});

export const sake = make("decor.sake", { size: [2, 1], height: 30 }, (p) => {
  const cask = (x: number, y: number, z: number, i: number) =>
    p.turn(x, y, z, z + 10, () => 4, R.plaster, 2.5, (t, f) => (Math.abs(t - 0.1) < 0.06 || Math.abs(t - 0.9) < 0.06 ? R.sand[1] : Math.hypot(f * 1.6 + 0.2, (t - 0.5) * 3) < 0.75 ? [R.lacquer[2], R.tile[1], R.foliage[2]][i % 3] : 0));
  for (const [i, x] of [6, 16, 26].entries()) cask(x, 8, 0, i);
  for (const [i, x] of [11, 21].entries()) cask(x, 8, 10, i + 1);
  cask(16, 8, 20, 0);
});

export const rice = make("decor.rice", { size: [1, 1], height: 22 }, (p) => {
  const bale = (y: number, z: number) => {
    for (let x = -7; x < 7; x++)
      for (let a = 0; a < 44; a++) {
        const [c, s] = [Math.cos((a / 44) * 6.283), Math.sin((a / 44) * 6.283)];
        p.dot(x, y + c * 3.4, z + 3.4 + s * 3.4, x === -5 || x === 0 || x === 5 ? R.wood[1] : x === 6 ? R.sand[1] : R.sand[s > 0.3 ? 4 : c > 0.2 ? 3 : 2]);
      }
    for (let q = -3; q <= 3; q++) for (let r = 0; r < 7; r++) if (Math.hypot(q, r - 3.4) < 3) p.dot(6, y + q, z + r, R.sand[(q + r) % 2 ? 1 : 2]);
    p.cast(-7, y - 3, z, 7, y + 3, z + 7);
  };
  bale(-4, 0);
  bale(4, 0);
  bale(0, 7);
});

export const scarecrow = make("decor.scarecrow", { size: [1, 1], height: 40 }, (p) => {
  p.post(0, 0, 0, 30, R.wood, 2);
  p.box(-10, 0, 20, 10, 1, 22, R.wood, 2);
  p.cloth(1, -7, 7, 11, 23, (x, z) => (Math.abs(x - 7) > 4 && z < 6 ? 0 : (x + z) % 5 === 0 ? R.tile[1] : z % 6 === 0 ? R.tile[3] : R.tile[2]));
  p.turn(0, 1, 23, 31, ball(3.2), R.plaster, 2.4);
  const [x, y] = p.at(0, 1, 27);
  for (const d of [-2, 1]) p.c.set(x + d, y, R.bark[0]);
  p.turn(0, 1, 29, 35, (t) => 7 * (1 - t) + 0.6, R.sand, 2.4);
});

export const rowboat = make("decor.boat", { size: [3, 1], height: 22, flat: true }, (p, _f, v) => {
  const wide = (x: number) => 6.4 * Math.sqrt(Math.max(0, 1 - ((x - 24) / 24) ** 2 * (x > 24 ? 1 : 0.65)));
  p.field(0, 48, 0, 16, (x, y) => {
    const e = Math.abs(y + 0.5 - 8) / Math.max(0.1, wide(x));
    if (e > 1) return NaN;
    const rim = 6 + ((x - 24) / 24) ** 2 * 4;
    return e > 0.72 || x < 2 || x > 45 ? rim : 3;
  }, 7, (x, y, d) => {
    const e = Math.abs(y + 0.5 - 8) / Math.max(0.1, wide(x));
    if (e > 0.72 || x < 2 || x > 45) return d ? R.wood[d > 4 ? 0 : 1] : R.wood[3];
    return d ? 0 : x % 6 === 0 ? R.wood[0] : R.wood[1];
  });
  p.box(14, 3, 5, 17, 13, 6, R.wood, 2);
  p.box(30, 3, 5, 33, 13, 6, R.wood, 2);
  if (v % 2) lantern(p, 42, 8, 11, 2.2, 8);
  p.line([20, 4, 6], [36, 15, 6], R.wood[3]);
});

export const signpost = make("decor.sign", { size: [1, 1], height: 28 }, (p, _f, v) => {
  p.post(0, 0, 0, 24, R.wood, 1);
  const board = (z: number, x0: number, x1: number) => p.box(x0, 1, z, x1, 2, z + 6, R.wood, 3, (f, a, q) => (f !== "top" && a > x0 + 1 && a < x1 - 1 && q > z + 1 && q < z + 5 && (a * 3 + q) % 4 < 2 ? R.bark[0] : 0));
  board(15, -9, 9);
  if (v % 2) board(7, -5, 11);
});

export const taiko = make("decor.taiko", { size: [1, 1], height: 32 }, (p) => {
  p.box(-7, -3, 0, 7, 3, 3, R.bark, 2);
  for (const x of [-6, 5]) p.post(x, 0, 3, 14, R.bark, 2);
  for (let y = -5; y < 6; y++)
    for (let a = -9; a <= 9; a++)
      for (let b = -9; b <= 9; b++) {
        const d = Math.hypot(a, b);
        const r = 7.6 + (1 - (y / 6) ** 2) * 1.2;
        if (d > r) continue;
        p.dot(a, y, 16 + b, y === 5 ? (d > r - 1.6 ? (Math.round(Math.atan2(a, b) * 5) % 2 ? R.lamp[1] : R.bark[1]) : d < 3 ? R.tile[1] : R.plaster[3]) : R.lacquer[b > 3 ? 2 : 1]);
      }
  p.cast(-8, -5, 8, 8, 6, 25);
});

export const daruma = make("decor.daruma", { size: [1, 1], height: 22 }, (p) => {
  p.turn(0, 0, 0, 17, (t) => 7 * Math.sqrt(Math.max(0.1, 1 - (t * 1.7 - 0.75) ** 2)), R.lacquer, 1.8);
  const [x, y] = p.at(0, 0, 11);
  for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) if (Math.hypot(i / 5.2, j / 3.4) < 1) p.c.set(x + i, y + 1 + j, R.plaster[i < 2 ? 3 : 2]);
  for (const [i, j] of [[-3, 0], [-2, 0], [2, 0], [3, 0], [-3, 1], [2, 1], [-4, -2], [-3, -2], [-2, -1], [2, -1], [3, -2], [4, -2]]) p.c.set(x + i, y + 1 + j, R.bark[0]);
  for (let j = 6; j < 9; j++) p.c.set(x, y + j, R.lamp[1]);
});

export const cairn = make("decor.cairn", { size: [1, 1], height: 22 }, (p) => {
  [[5.5, 0, 5], [4.4, 5, 9], [3.4, 9, 12], [2.4, 12, 15], [1.5, 15, 17]].forEach(([r, a, b], i) => p.turn(i % 2 ? 0.7 : -0.5, 0, a, b, (t) => r * (1 - Math.abs(t - 0.4) * 0.3), R.stone, 2.6 + (i % 2) * 0.5));
});

export const firewood = make("decor.firewood", { size: [2, 1], height: 24 }, (p) => {
  for (const x of [2, 29]) p.post(x, 3, 0, 17);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 7; i++) {
      const x = 5 + i * 3.6 + (row % 2) * 1.6;
      p.box(Math.round(x), 3, row * 4, Math.round(x) + 3, 12, row * 4 + 4, R.bark, 2, (f, a, z) => (f === "left" !== p.mirror && f !== "top" ? ((a + z) % 3 ? R.wood[3] : R.wood[2]) : 0));
    }
  for (const x of [2, 29]) p.post(x, 13, 0, 17);
  p.field(-1, 33, 0, 16, (_x, y) => 21 - y * 0.25, 2, (x, _y, d) => (d ? R.bark[0] : x % 6 === 0 ? R.wood[0] : R.wood[2]));
});

export const rack = make("decor.rack", { size: [2, 1], height: 30, frames: 3 }, (p, f, v) => {
  for (const x of [3, 28]) {
    p.line([x, 4, 0], [x, 8, 22], R.wood[2]);
    p.line([x, 12, 0], [x, 8, 22], R.wood[3]);
  }
  p.box(1, 7, 21, 31, 9, 23, R.crop, 1);
  p.cast(5, 8, 7, 27, 10, 22);
  p.cloth(9, 5, 27, 6, 22, (x, z) => {
    const u = x % 8;
    if (u === 7) return 0;
    if (z < 3 && (x * 5 + f) % 3 === 0) return 0;
    if (v % 2) return [R.lacquer, R.tile, R.plaster][Math.floor(x / 8)][z % 5 === 0 ? 1 : 2];
    return R.sand[z > 12 ? 1 : (x + z + (z < 7 ? f : 0)) % 3 ? 3 : 2];
  });
});

export const postbox = make("decor.postbox", { size: [1, 1], height: 30 }, (p) => {
  p.turn(0, 0, 0, 3, () => 4, R.stone, 2);
  p.turn(0, 0, 3, 21, () => 3.4, R.lacquer, 1.8, (t, f) => (Math.abs(t - 0.78) < 0.04 && Math.abs(f) < 0.6 ? R.bark[0] : Math.abs(t - 0.5) < 0.1 && Math.abs(f) < 0.4 ? R.plaster[3] : 0));
  p.turn(0, 0, 21, 27, (t) => 4.4 * Math.sqrt(1 - t * 0.9), R.lacquer, 2);
});

export const kadomatsu = make("decor.kadomatsu", { size: [1, 1], height: 30 }, (p) => {
  p.turn(0, 0, 0, 9, () => 4.4, R.sand, 2.4, (t) => (Math.abs(t - 0.5) < 0.12 ? R.lacquer[2] : 0));
  for (const [x, y, h] of [[-3, -1, 20], [2, -3, 26], [2, 2, 17]]) p.turn(x, y, 9, h, () => 1.5, [R.foliage[1], ...R.crop], 2, (t) => (t > 0.94 ? R.sand[4] : 0));
  const [x, y] = p.at(0, 0, 10);
  for (let i = 0; i < 34; i++) p.c.set(x - 8 + Math.floor(hash(i, 1, 41) * 16), y - 2 + Math.floor(hash(i, 2, 41) * 5), R.foliage[1 + Math.floor(hash(i, 3, 41) * 4)]);
  for (const [a, b] of [[-5, 1], [5, 0], [0, 3]]) for (const [i, j] of [[0, 0], [1, 0], [0, 1]]) p.c.set(x + a + i, y + b + j, R.lacquer[i ? 1 : 2]);
});

export const bonsai = make("decor.bonsai", { size: [1, 1], height: 30 }, (p) => {
  for (const [x, y] of [[-6, -4], [5, -4], [-6, 3], [5, 3]]) p.box(x, y, 0, x + 1, y + 1, 8, R.bark, 2);
  p.box(-7, -5, 8, 7, 5, 10, R.wood, 1);
  p.box(-5, -3, 10, 5, 3, 13, R.tile, 2);
  p.line([0, 0, 13], [3, 0, 18], R.bark[2]);
  p.line([1, 0, 13], [4, 0, 18], R.bark[3]);
  p.line([3, 0, 18], [-2, 0, 24], R.bark[2]);
  for (const [x, z, r] of [[7, 18, 5], [-6, 21, 5.4], [0, 25, 5]]) p.turn(x / 2, -x / 2, z, z + 4, (t) => (r / 1.4) * (1 - t * 0.4), R.foliage, 2.7, (t, f) => (hash(Math.round(f * 6), Math.round(t * 4), x + 50) > 0.7 ? R.foliage[2] : 0));
});

export const snowman = make("decor.snowman", { size: [1, 1], height: 28 }, (p) => {
  const snow = [R.tile[3], R.tile[4], R.plaster[3], R.plaster[3]];
  p.turn(0, 0, 0, 12, (t) => 6.6 * Math.sqrt(Math.max(0.1, 1 - (t * 1.5 - 0.6) ** 2)), snow, 1.6);
  p.turn(0, 0, 11, 20, ball(4.4), snow, 1.7);
  const [x, y] = p.at(0, 0, 16);
  for (const [a, b] of [[-2, 0], [2, 0], [-1, 3], [0, 3], [1, 3]]) p.c.set(x + a, y + b, R.bark[0]);
  p.turn(0, 0, 19, 24, () => 3, R.lacquer, 2);
});

export const windChimes = make("decor.chimes", { size: [2, 1], height: 34, frames: 4 }, (p, f) => {
  for (const x of [2, 29]) p.post(x, 8, 0, 28, R.wood, 2);
  p.box(0, 7, 27, 32, 9, 29, R.wood, 2);
  for (let i = 0; i < 5; i++) {
    const x = 6 + i * 5;
    p.line([x, 8, 27], [x, 8, 22], R.stone[1]);
    p.turn(x, 8, 18, 22, (t) => 1.8 - t, [R.tile, R.lacquer, R.foliage][i % 3], 2.6);
    for (let q = 0; q < 6; q++) p.dot(x + Math.round((q * f * ((i % 2) + 1)) / 8), 8, 17 - q, q < 2 ? R.stone[1] : R.plaster[3]);
  }
});

export const shrineBox = make("decor.hokora", { size: [1, 1], height: 38, lamps: [[0, 6, 14, 14]] }, (p) => {
  p.box(-7, -7, 0, 7, 7, 8, R.stone, 3, masonry(5));
  p.box(-5, -5, 8, 5, 4, 20, R.wood, 2, (f, a, z) => (f === "left" !== p.mirror && f !== "top" && Math.abs(a) < 3 && z < 18 ? (a === 0 ? R.bark[1] : PAPER_LIT[1]) : 0));
  p.gable(-8, 8, -8, 9, 20, 9, "bark");
  p.box(-5, 5, 17, 5, 6, 19, R.sand, 3);
});

// Lights
export const paperLantern = make("light.post", { size: [1, 1], height: 44, lamps: [[7, 0, 24, 34]] }, (p, _f, v) => {
  p.turn(0, 0, 0, 3, () => 2.4, R.stone, 3);
  p.post(0, 0, 3, 40, R.wood, 2);
  p.box(-1, -1, 38, 10, 1, 40, R.wood, 2);
  p.line([3, 0, 33], [8, 0, 38], R.wood[1]);
  p.line([8, 0, 37], [8, 0, 33], R.bark[1]);
  lantern(p, 8, 0, 21, 3, 12, v % 2 === 1);
});

export const lanternString = make("light.string", { size: [4, 1], height: 48, frames: 3, lamps: [[12, 8, 26, 26], [32, 8, 22, 26], [52, 8, 26, 26]] }, (p, f) => {
  for (const x of [2, 61]) p.post(x, 8, 0, 42, R.wood, 2);
  p.line([2, 8, 40], [61, 8, 40], R.bark[1], 9);
  for (let i = 0; i < 5; i++) {
    const x = 11 + i * 10;
    const z = 40 - 9 * Math.sin(((x - 2) / 59) * Math.PI);
    lantern(p, x + (i % 2 ? 0 : f >> 1), 8, Math.round(z) - 10, 2.4, 9, i % 2 === 1);
  }
});

export const flame = (p: Pen, x: number, y: number, z: number, f: number, size = 1) => {
  const [sx, sy] = p.at(x, y, z);
  const h = [9, 11, 8, 10][f % 4] * size;
  for (let i = 0; i < h; i++) {
    const t = i / h;
    const w = 3.2 * size * Math.sin(Math.PI * (0.25 + t * 0.75)) + 0.2;
    const lean = Math.round(Math.sin(t * 4 + f * 1.8) * t * 1.6);
    for (let d = -Math.round(w); d <= Math.round(w); d++) p.c.set(sx + d + lean, sy - i, FIRE[Math.abs(d) < w * 0.45 && t < 0.6 ? 2 : t < 0.7 ? 1 : 0]);
  }
};

export const torch = make("light.torch", { size: [1, 1], height: 44, frames: 4, fps: 7, lamps: [[0, 0, 32, 42]] }, (p, f) => {
  for (const [x, y] of [[-6, -2], [4, -5], [2, 6]]) p.line([x, y, 0], [0, 0, 22], R.bark[x < 0 ? 2 : 1]);
  for (const [x, y] of [[-5, -2], [5, -5], [3, 6]]) p.line([x, y, 0], [1, 0, 22], R.bark[2]);
  p.turn(0, 0, 21, 27, (t) => 3 + t * 2, R.tile, 1.4, (_t, q) => (Math.round((q + 1) * 6) % 3 === 0 ? R.lamp[0] : 0));
  flame(p, 0, 0, 27, f);
});

export const campfire = make("light.campfire", { size: [1, 1], height: 24, frames: 4, fps: 7, lamps: [[0, 0, 8, 40]] }, (p, f) => {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 3.9;
    if (Math.sin(a) + Math.cos(a) < 0) p.turn(Math.cos(a) * 6, Math.sin(a) * 6, 0, 3, () => 1.8, R.stone, 2);
  }
  p.line([-5, -3, 1], [5, 3, 3], R.bark[2]);
  p.line([-3, 5, 1], [4, -5, 3], R.bark[1]);
  flame(p, 0, 0, 2, f, 1.1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 3.9;
    if (Math.sin(a) + Math.cos(a) >= 0) p.turn(Math.cos(a) * 6, Math.sin(a) * 6, 0, 3, () => 1.8, R.stone, 3);
  }
});

export const gardenLight = make("light.garden", { size: [1, 1], height: 26, lamps: [[0, 0, 9, 24]] }, (p) => {
  for (const [x, y] of [[-5, -5], [4, -5], [-5, 4], [4, 4]]) p.box(x, y, 0, x + 2, y + 2, 5, R.stone, 3);
  p.box(-4, -4, 5, 4, 4, 7, R.stone, 3);
  p.box(-3, -3, 7, 3, 3, 13, R.stone, 2, (f, a) => (f !== "top" && Math.abs(a) < 2 ? PAPER_LIT[2] : 0));
  for (let i = 0; i < 6; i++) p.turn(0, 0, 13 + i, 14 + i, () => 8 * Math.sqrt(1 - i / 6.5), R.stone, 3);
  p.turn(0, 0, 19, 22, (t) => 1.6 - t, R.stone, 3);
});

export const andon = make("light.andon", { size: [1, 1], height: 26, lamps: [[0, 0, 12, 26]] }, (p) => {
  p.box(-5, -5, 0, 5, 5, 2, R.bark, 2);
  p.box(-4, -4, 2, 4, 4, 20, R.wood, 2, (f, a, z) => (f === "top" ? R.bark[1] : a === -4 || a === 3 || z === 2 || z === 19 || z === 10 ? R.bark[f === "left" ? 2 : 1] : PAPER_LIT[z > 5 && z < 16 ? 2 : 1]));
  p.box(-5, -5, 20, 5, 5, 21, R.bark, 2);
});

export const streetLamp = make("light.street", { size: [1, 1], height: 52, lamps: [[0, 0, 40, 40]] }, (p) => {
  p.box(-3, -3, 0, 3, 3, 4, R.stone, 3);
  p.box(-1, -1, 4, 1, 1, 34, R.bark, 1);
  p.box(-4, -4, 34, 4, 4, 36, R.bark, 2);
  p.box(-3, -3, 36, 3, 3, 44, R.bark, 2, (f, a) => (f !== "top" && a > -3 && a < 2 ? PAPER_LIT[2] : 0));
  p.hip(0, 0, 7, 7, 44, 6, "bark", 0, 0);
});

export const lanternRack = make("light.rack", { size: [2, 1], height: 44, lamps: [[8, 9, 20, 30], [24, 9, 20, 30]] }, (p) => {
  for (const x of [2, 29]) p.post(x, 8, 0, 36, R.lacquer, 2);
  for (const z of [22, 35]) p.box(0, 7, z, 32, 9, z + 2, R.lacquer, 2);
  for (const z of [11, 24]) for (const x of [7, 16, 25]) lantern(p, x, 9, z, 2.6, 10);
  p.gable(-1, 33, 2, 15, 37, 5, "tile");
});

export const floating = make("light.floating", { size: [1, 1], height: 18, flat: true, lamps: [[0, 0, 7, 22]] }, (p, _f, v) => {
  p.box(-5, -5, 0, 5, 5, 2, R.wood, 2);
  p.box(-3, -3, 2, 3, 3, 12, R.plaster, 3, (f, a, z) => (f === "top" ? R.bark[1] : a === -3 || a === 2 ? R.bark[1] : v % 2 && z > 4 && z < 9 && Math.abs(a) < 2 ? R.lacquer[2] : PAPER_LIT[2]));
});

export const bambooLight = make("light.bamboo", { size: [1, 1], height: 28, lamps: [[-3, 1, 10, 20], [4, 1, 7, 18]] }, (p) => {
  for (const [x, y, h] of [[0, -4, 22], [-4, 2, 17], [4, 2, 12]])
    p.turn(x, y, 0, h, () => 2.2, [R.foliage[1], ...R.crop], 2, (t, f) => (t > 0.93 ? PAPER_LIT[2] : Math.abs(t - 0.5) < 0.04 ? R.foliage[3] : Math.abs(f) < 0.5 && t > 0.6 && Math.floor(t * h) % 3 === 0 ? PAPER_LIT[2] : 0));
});

export const steppedLantern = make("light.shrine", { size: [1, 1], height: 46, lamps: [[0, 0, 26, 30]] }, (p) => {
  p.box(-6, -6, 0, 6, 6, 4, R.stone, 3);
  p.box(-2, -2, 4, 2, 2, 20, R.lacquer, 2);
  p.box(-5, -5, 20, 5, 5, 22, R.lacquer, 2);
  p.box(-4, -4, 22, 4, 4, 31, R.lacquer, 2, (f, a, z) => (f !== "top" && a > -4 && a < 3 && z < 30 ? (a === 0 ? R.lacquer[1] : PAPER_LIT[2]) : 0));
  p.hip(0, 0, 9, 9, 31, 8, "tile", 0, 2);
  p.turn(0, 0, 38, 42, (t) => 1.6 - t, R.lamp, 1.5);
});

/** Flames and smoke over a burning building. */
export const blaze = make("fx.fire", { size: [1, 1], height: 60, room: 24, frames: 4, fps: 8, flat: true, lamps: [[0, 0, 16, 60]] }, (p, f) => {
  for (let i = 0; i < 9; i++) {
    const t = (i / 9 + f / 36) % 1;
    const [sx, sy] = p.at(0, 0, 26 + t * 32);
    const r = 2 + t * 3;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r) p.c.set(Math.round(sx + x + Math.sin(i * 2.1) * 6 + t * 8), Math.round(sy + y), R.tile[i % 2 ? 1 : 2]);
  }
  flame(p, -10, 6, 10, f + 1, 1.5);
  flame(p, 9, -7, 12, f + 2, 1.6);
  flame(p, 0, 0, 16, f, 2.2);
  flame(p, 8, 10, 6, f + 3, 1.4);
});
