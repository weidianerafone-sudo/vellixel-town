import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { PAPER_LIT, R } from "../palette";
import { Pen, piece, type FacePaint } from "../piece";

/** Paper doors: a lattice over panels that glow at night. */
const shoji = (h: number, pitch = 14): FacePaint => (face, a, z) => {
  if (face === "top") return 0;
  const u = ((a % pitch) + pitch) % pitch;
  if (u < 2) return R.bark[face === "left" ? 2 : 1];
  if (z >= h) return R.bark[face === "left" ? 2 : 1];
  return (u - 2) % 4 === 3 || z % 5 === 4 ? R.wood[1] : (u + z) % 8 < 5 ? PAPER_LIT[2] : PAPER_LIT[1];
};

const slats = (gap = 3): FacePaint => (face, a, z) => (face === "top" ? 0 : a % gap === 0 ? R.bark[0] : z % 12 === 11 ? R.bark[2] : 0);

/** Fitted stones for footings and castle walls. */
export const masonry = (size = 7): FacePaint => (face, a, z) => {
  if (face === "top") return hash(a >> 2, z >> 2, 3) > 0.7 ? R.stone[3] : 0;
  const row = Math.floor(z / (size * 0.7));
  const at = a + (row % 2) * (size / 2) + hash(row, 1, 4) * 3;
  const id = hash(Math.floor(at / size), row, 6);
  if (at % size < 1 || z % Math.ceil(size * 0.7) === 0) return R.stone[0];
  return R.stone[(face === "left" ? 2 : 1) + (id > 0.6 ? 1 : 0)];
};

/** Noren: cloth in strips with a round mark on each. */
export const noren = (p: Pen, y: number, x0: number, x1: number, z0: number, z1: number, ramp: readonly number[], s = 2) =>
  p.cloth(y, x0, x1, z0, z1, (x, z) => {
    const u = x % 9;
    if (u === 8 && z < z1 - z0 - 2) return 0;
    if (Math.hypot(u - 3.5, z - (z1 - z0) / 2) < 2) return R.plaster[3];
    return ramp[z === z1 - z0 - 1 ? s - 1 : u === 0 ? s + 1 : s];
  });

const lampBox = (p: Pen, x: number, y: number, z: number, r = 2, h = 6) => p.turn(x, y, z, z + h, (t) => (t < 0.15 || t > 0.85 ? r - 0.6 : r), PAPER_LIT, 1, (t) => (t < 0.1 || t > 0.9 ? R.bark[0] : 0));

export const pagoda = (mirror: boolean): Sprite =>
  piece({
    key: "building.pagoda", size: [4, 4], height: 158, mirror, room: 14,
    lamps: [[32, 48, 16, 30]],
    draw: (p) => {
      p.box(3, 3, 0, 61, 61, 6, R.stone, 3, masonry());
      p.box(26, 58, 0, 38, 64, 3, R.stone, 3);
      for (let i = 0; i < 3; i++) {
        const half = 18 - i * 3.5;
        const z = 6 + i * 34;
        const [a, b] = [Math.round(32 - half), Math.round(32 + half)];
        p.box(a - 4, a - 4, z, b + 4, b + 4, z + 2, R.lacquer, 2);
        p.box(a, a, z + 2, b, b, z + 21, R.plaster, 3, (f, u, h) => {
          if (f === "top") return 0;
          const w = u - a;
          const q = w / (b - a);
          if (w < 2 || w >= b - a - 2 || Math.abs(q - 0.34) < 0.035 || Math.abs(q - 0.66) < 0.035 || h - z > 18) return R.lacquer[f === "left" ? 2 : 1];
          if (q > 0.34 && q < 0.66) return i ? (w % 3 ? R.bark[1] : R.wood[1]) : w % 4 === 1 || (h - z) % 5 === 4 ? R.wood[1] : PAPER_LIT[2];
          return 0;
        });
        for (const [x, y] of [[a - 3, b + 2], [b + 2, b + 2], [b + 2, a - 3]]) p.box(x, y, z + 2, x + 1, y + 1, z + 7, R.lacquer, 2);
        for (let q = a - 3; q < b + 3; q++) {
          p.dot(q, b + 3, z + 7, R.lacquer[p.mirror ? 2 : 3]);
          p.dot(b + 3, q, z + 7, R.lacquer[p.mirror ? 3 : 2]);
        }
        p.hip(32, 32, half + 12 - i, half + 12 - i, z + 21, 15, "tile", i < 2 ? half - 5 : 0, 5);
      }
      p.turn(32, 32, 122, 126, () => 3, R.tile, 2);
      p.turn(32, 32, 126, 150, (t) => (Math.floor(t * 24) % 4 < 2 && t < 0.7 ? 2.4 : 0.7), R.wood, 3);
      p.turn(32, 32, 150, 154, (t) => 1.6 - t, R.lamp, 2);
    },
  });

export const teahouse = (mirror: boolean): Sprite =>
  piece({
    key: "building.teahouse", size: [3, 3], height: 62, mirror, lamps: [[20, 40, 12, 32]],
    draw: (p) => {
      p.box(3, 3, 0, 45, 45, 2, R.stone, 3);
      p.box(5, 5, 2, 43, 43, 6, R.wood, 2, (f, a, z) => (f === "top" ? (z % 4 === 0 ? R.wood[1] : 0) : a % 9 === 0 ? R.bark[1] : 0));
      p.box(8, 8, 6, 36, 34, 27, R.sand, 1, (f, a, z) => (f === "left" !== p.mirror ? shoji(24)(f, a - 8, z - 6) : f === "top" ? 0 : a < 10 || a > 31 || z > 24 ? R.bark[1] : z > 13 && z < 21 && a > 15 && a < 26 ? (a % 3 ? PAPER_LIT[1] : R.bark[1]) : 0));
      for (const [x, y] of [[7, 41], [24, 41], [41, 41], [41, 24], [41, 7]]) p.post(x, y, 6, 27);
      p.box(14, 37, 6, 22, 41, 8, R.lacquer, 2);
      p.hip(24, 24, 27, 27, 27, 24, "thatch", 2, 2);
      p.box(20, 20, 50, 28, 28, 54, R.bark, 2);
    },
  });

export const townhouse = (variant: number, mirror: boolean): Sprite =>
  piece({
    key: "building.townhouse", size: [3, 4], height: 74, mirror, lamps: [[24, 62, 16, 34]],
    draw: (p) => {
      const cloth = [R.tile, R.lacquer, R.foliage][variant % 3];
      p.box(2, 2, 0, 46, 60, 3, R.stone, 3);
      p.box(4, 4, 3, 44, 56, 26, R.wood, 1, (f, a, z) => {
        if (f === "top") return 0;
        if (f === "left" === p.mirror) return a % 12 < 1 ? R.bark[1] : z % 6 === 0 ? R.wood[0] : 0;
        if (a < 6 || a > 41 || (a > 17 && a < 20)) return R.bark[f === "left" ? 2 : 1];
        return a > 19 ? (a % 3 === 0 ? R.bark[1] : z > 8 ? PAPER_LIT[1] : R.wood[0]) : z < 20 ? R.bark[0] : PAPER_LIT[1];
      });
      noren(p, 57, 6, 18, 14, 24, cloth);
      p.box(4, 8, 26, 44, 52, 46, R.plaster, 3, (f, a, z) => {
        if (f === "top") return 0;
        if (a === 4 || a === 43 || a === 8 || a === 51 || z > 44) return R.bark[1];
        if (f === "left" !== p.mirror && z > 31 && z < 41 && a > 9 && a < 38) return a % 4 < 2 ? R.bark[1] : PAPER_LIT[1];
        return 0;
      });
      p.field(0, 48, 50, 63, (_x, y) => 32 - (y - 50) * 0.55, 3, (x, y, d) => (d ? R.tile[0] : y > 60 ? R.tile[4] : x % 5 === 0 ? R.tile[1] : R.tile[x % 5 === 1 ? 3 : 2]));
      p.gable(0, 48, 3, 57, 45, 19, "tile");
      if (variant % 3 === 1) lampBox(p, 5, 62, 15, 3, 9);
      if (variant % 3 === 2) p.box(40, 58, 12, 42, 63, 26, R.wood, 2);
    },
  });

export const castle = (mirror: boolean): Sprite =>
  piece({
    key: "building.castle", size: [6, 6], height: 196, mirror, room: 14, lamps: [[48, 80, 44, 40]],
    draw: (p) => {
      // The stone base leans in as it rises.
      const wall = masonry(9);
      for (let i = 0; i < 30; i++) {
        const k = Math.round(2 + 9 * Math.sqrt(i / 30));
        p.box(k, k, i, 96 - k, 96 - k, i + 1, R.stone, 3, (f, a) => (f === "top" ? (i < 29 ? wall(p.mirror ? "right" : "left", a, i) : 0) : wall(f, a, i)));
      }
      p.box(38, 85, 0, 58, 94, 21, R.stone, 3, masonry());
      p.box(42, 94, 0, 54, 95, 16, R.wood, 1, (f, a, z) => (f === "top" ? 0 : a % 4 === 0 || z === 5 || z === 11 ? R.bark[0] : 0));
      const stages: [number, number, number][] = [[14, 30, 28], [21, 68, 24], [28, 103, 22]];
      stages.forEach(([k, z, h], i) => {
        const e = 96 - k;
        p.box(k, k, z, e, e, z + h, R.plaster, 3, (f, a, q) => {
          if (f === "top") return 0;
          const u = a - k;
          const v = q - z;
          if (v < 7) return u % 6 === 0 ? R.bark[0] : R.bark[f === "left" ? 1 : 0];
          if (v === 7) return R.wood[1];
          return v > 11 && v < 19 && u % 13 > 5 && u % 13 < 11 && u < e - k - 4 ? (u % 2 ? R.bark[0] : PAPER_LIT[1]) : 0;
        });
        const r = 48 - k + 9;
        p.hip(48, 48, r, r, z + h - 1, i === 2 ? 15 : 14, "tile", i === 2 ? 0 : 48 - stages[i + 1][0] - 1, 5);
      });
      p.box(26, 44, 138, 70, 52, 142, R.tile, 3);
      p.gable(26, 70, 33, 63, 131, 18, "tile");
      for (const x of [27, 66]) {
        p.box(x, 46, 148, x + 3, 50, 154, R.lamp, 1);
        p.box(x === 27 ? x - 2 : x + 2, 47, 153, x === 27 ? x + 1 : x + 5, 49, 158, R.lamp, 1);
      }
    },
  });

export const temple = (mirror: boolean): Sprite =>
  piece({
    key: "building.temple", size: [6, 5], height: 96, mirror, room: 12, lamps: [[48, 72, 22, 50]],
    draw: (p) => {
      p.box(2, 2, 0, 94, 78, 7, R.stone, 3, masonry());
      for (let i = 0; i < 4; i++) p.box(36, 78 - i * 2, 0, 60, 80 - i * 2, 1 + i * 2, R.stone, 3);
      p.box(6, 6, 7, 90, 74, 10, R.wood, 2);
      p.box(14, 12, 10, 82, 62, 38, R.plaster, 3, (f, a, z) => {
        if (f === "top") return 0;
        const u = a - 14;
        if (u % 17 < 2 || z > 34 || z < 12) return R.lacquer[f === "left" ? 2 : 1];
        const bay = Math.floor(u / 17);
        return f === "left" !== p.mirror ? (bay === 1 || bay === 2 ? ((u % 17) % 4 === 1 || z % 5 === 0 ? R.wood[1] : PAPER_LIT[2]) : z > 16 && z < 30 ? (u % 3 ? R.foliage[2] : R.foliage[1]) : 0) : 0;
      });
      for (const x of [8, 24, 41, 55, 72, 87]) p.box(x - 1, 70, 10, x + 2, 73, 37, R.lacquer, 2);
      for (const y of [56, 40, 24, 8]) p.box(86, y, 10, 89, y + 3, 37, R.lacquer, 2);
      p.box(6, 69, 35, 90, 73, 39, R.lacquer, 2, (f, a) => (f !== "top" && a % 8 < 2 ? R.lamp[1] : 0));
      p.hip(48, 40, 54, 46, 39, 26, "tile", 15, 6);
      p.gable(24, 72, 26, 54, 62, 17, "tile");
      p.box(22, 38, 78, 74, 42, 82, R.tile, 3);
      lampBox(p, 33, 75, 22, 3, 9);
      lampBox(p, 63, 75, 22, 3, 9);
    },
  });

export const templeGate = (mirror: boolean): Sprite =>
  piece({
    key: "building.gate", size: [4, 2], height: 74, mirror, lamps: [[32, 28, 26, 28]],
    draw: (p) => {
      for (const x of [4, 20, 42, 58]) for (const y of [6, 24]) {
        p.box(x - 1, y - 1, 0, x + 5, y + 5, 2, R.stone, 3);
        p.box(x, y, 2, x + 4, y + 4, 38, R.lacquer, 2);
      }
      for (const [a, b] of [[8, 20], [46, 58]]) p.box(a, 14, 2, b, 18, 34, R.plaster, 3, (f, u, z) => (f !== "top" && (z < 14 || z > 31) ? (u % 4 ? R.lacquer[1] : R.bark[1]) : 0));
      p.box(1, 24, 34, 65, 28, 40, R.lacquer, 2, (f, a) => (f !== "top" && a % 7 < 2 ? R.lamp[1] : 0));
      p.gable(-4, 68, -5, 37, 40, 20, "tile");
      p.box(26, 29, 30, 38, 31, 37, R.wood, 2, (f, a, z) => (f !== "top" && a > 27 && a < 37 && z > 31 && z < 36 ? R.plaster[3] : 0));
      lampBox(p, 32, 33, 20, 3, 10);
    },
  });

export const bellTower = (mirror: boolean): Sprite =>
  piece({
    key: "building.bell", size: [2, 2], height: 66, mirror,
    draw: (p) => {
      p.box(1, 1, 0, 31, 31, 8, R.stone, 3, masonry());
      p.post(6, 6, 8, 40, R.wood, 2);
      p.post(26, 6, 8, 40, R.wood, 2);
      p.turn(16, 16, 16, 34, (t) => (t < 0.12 ? 7 : t < 0.8 ? 6 : 6 - (t - 0.8) * 18), R.foliage, 2.3, (t) => (Math.abs(t - 0.3) < 0.04 || Math.abs(t - 0.62) < 0.04 ? R.foliage[1] : 0));
      p.turn(16, 16, 34, 38, () => 1, R.bark, 1);
      p.post(6, 26, 8, 40, R.wood, 2);
      p.post(26, 26, 8, 40, R.wood, 2);
      p.box(4, 25, 36, 28, 27, 39, R.wood, 1);
      p.hip(16, 16, 21, 21, 40, 17, "tile", 0, 4);
      p.turn(16, 16, 56, 61, (t) => 2 - t, R.tile, 3);
    },
  });

export const ramen = (variant: number, mirror: boolean): Sprite =>
  piece({
    key: "building.ramen", size: [2, 2], height: 50, mirror, lamps: [[16, 26, 20, 34], [2, 28, 18, 22]],
    draw: (p) => {
      p.box(3, 4, 0, 29, 22, 15, R.wood, 2, (f, a, z) => (f === "top" ? 0 : a % 6 === 0 ? R.wood[1] : z === 14 ? R.wood[3] : 0));
      for (const [x, y] of [[4, 5], [28, 5]]) p.post(x, y, 15, 34);
      p.turn(10, 10, 15, 21, () => 4, R.tile, 3);
      p.turn(20, 10, 15, 20, () => 3.4, R.stone, 3);
      for (const x of [7, 14, 21]) p.turn(x, 18, 15, 18, (t) => 1.4 + t, R.lacquer, 2, (t) => (t > 0.8 ? R.lamp[2] : 0));
      for (const [x, y] of [[4, 21], [28, 21]]) p.post(x, y, 15, 34);
      noren(p, 24, 2, 30, 22, 33, variant ? R.tile : R.lacquer, 2);
      p.gable(-2, 34, -2, 29, 33, 11, variant ? "board" : "tile");
      lampBox(p, 2, 28, 16, 3, 10);
      for (const x of [8, 17, 26]) p.turn(x, 29, 0, 8, (t) => (t > 0.7 ? 3 : 1), R.wood, 2);
    },
  });

export const market = (variant: number, mirror: boolean): Sprite =>
  piece({
    key: "building.market", size: [2, 1], height: 40, mirror,
    draw: (p) => {
      for (const x of [2, 30]) p.post(x, 2, 0, 30);
      p.box(2, 3, 0, 30, 13, 9, R.wood, 2, (f, a) => (f !== "top" && a % 7 === 0 ? R.wood[0] : 0));
      const goods = [R.lacquer, R.lamp, R.foliage, R.sakura];
      for (let i = 0; i < 4; i++) {
        p.box(3 + i * 7, 4, 9, 9 + i * 7, 12, 11, R.wood, 1);
        for (const [a, b] of [[1, 1], [4, 1], [2, 3], [1, 5], [4, 5], [3, 7]]) p.turn(3 + i * 7 + a, 4 + b, 11, 14, () => 1.3, goods[(i + variant) % 4], 2);
      }
      for (const x of [2, 30]) p.post(x, 14, 0, 28);
      p.cast(-1, -1, 30, 33, 17, 34);
      const stripe = variant ? R.tile : R.lacquer;
      p.field(-1, 33, -1, 17, (_x, y) => 34 - y * 0.42, 2, (x, y, d) => (d ? stripe[0] : Math.floor((x + 1) / 5) % 2 ? R.plaster[y > 15 ? 1 : 3] : stripe[y > 15 ? 1 : 2]));
    },
  });

export const hotspring = (mirror: boolean): Sprite =>
  piece({
    key: "building.hotspring", size: [4, 4], height: 50, mirror, frames: 6, fps: 5,
    draw: (p, f) => {
      p.field(4, 60, 4, 60, () => 1, 1, (x, y) => {
        const d = Math.hypot(x - 32, y - 32) + (hash(x >> 3, y >> 3, 14) - 0.5) * 4;
        return d > 27 ? 0 : d > 24 ? R.stone[1] : hash(x >> 2, y >> 1, 15 + (f >> 1)) > 0.86 ? R.water[5] : R.water[d > 17 ? 4 : 3];
      });
      const stones = Array.from({ length: 22 }, (_, i) => ({ a: (i / 22) * Math.PI * 2, r: 3.4 + hash(i, 2, 16) * 2.4 })).map(({ a, r }) => ({ x: 32 + Math.cos(a) * 26, y: 32 + Math.sin(a) * 26, r })).sort((a, b) => a.x + a.y - b.x - b.y);
      for (const s of stones.filter((q) => q.x + q.y < 64)) p.turn(s.x, s.y, 0, Math.round(s.r * 1.6), (t) => s.r * Math.sqrt(1 - t * t * 0.7), R.stone, 2.6);
      // Bamboo spout with the bucket beside it.
      p.box(8, 28, 0, 12, 32, 16, R.stone, 3);
      p.box(12, 29, 13, 20, 31, 15, R.crop, 1);
      for (let z = 2; z < 13; z++) p.dot(20, 30, z, (z + f * 2) % 4 ? R.water[5] : R.plaster[3]);
      for (const s of stones.filter((q) => q.x + q.y >= 64)) p.turn(s.x, s.y, 0, Math.round(s.r * 1.6), (t) => s.r * Math.sqrt(1 - t * t * 0.7), R.stone, 2.6);
      p.turn(54, 14, 0, 7, () => 3.4, R.wood, 2.4, (t) => (Math.abs(t - 0.5) < 0.1 ? R.bark[1] : 0));
      for (let i = 0; i < 7; i++) {
        const t = ((i * 0.37 + f / 6) % 1);
        const [x, y] = [18 + hash(i, 1, 17) * 28, 18 + hash(i, 2, 17) * 28];
        const [sx, sy] = p.at(x, y, 4 + t * 20);
        for (let q = 0; q < 6 - t * 4; q++) p.c.set(sx + q + Math.round(Math.sin(t * 6 + i) * 3), sy + (q % 2), R.plaster[3]);
      }
    },
  });

export const watermill = (mirror: boolean): Sprite =>
  piece({
    key: "building.watermill", size: [4, 3], height: 62, mirror, room: 14, frames: 4, fps: 6, lamps: [[20, 40, 16, 26]],
    draw: (p, f) => {
      p.box(3, 3, 0, 45, 41, 5, R.stone, 3, masonry());
      p.box(6, 6, 5, 42, 38, 28, R.wood, 1, (face, a, z) => {
        if (face === "top") return 0;
        if (a % 11 < 2 || z > 25) return R.bark[face === "left" ? 2 : 1];
        if (face === "left" !== p.mirror && a > 18 && a < 28 && z > 11 && z < 21) return a % 3 ? PAPER_LIT[1] : R.bark[1];
        return z % 5 === 0 ? R.wood[0] : 0;
      });
      p.gableWall(42, 6, 38, 28, 27, 24, [-1, 45], R.wood, 2);
      p.gable(0, 46, -1, 45, 27, 24, "thatch");
      // The wheel turns in the plane of the side wall.
      const [cy, cz, r] = [22, 17, 17];
      for (let x = 50; x < 56; x++) {
        for (let a = 0; a < 200; a++) {
          const t = (a / 200) * Math.PI * 2;
          for (const q of [r, r - 1, r - 5]) p.dot(x, cy + Math.cos(t) * q, cz + Math.sin(t) * q, x === 55 ? (q === r - 1 ? R.wood[1] : R.wood[2]) : R.bark[1]);
        }
        for (let s = 0; s < 8; s++) {
          const t = ((s + f / 4) / 8) * Math.PI * 2;
          for (let q = 0; q < r + 1; q++) if (x === 55 || q > r - 5) p.dot(x, cy + Math.cos(t) * q, cz + Math.sin(t) * q, x === 55 ? R.wood[3] : R.wood[1]);
        }
      }
      p.box(46, 20, 15, 58, 24, 19, R.bark, 2);
      p.cast(50, 6, 0, 56, 38, 32);
      for (let y = 2; y < 44; y += 2) p.dot(53 + ((y * 7 + f) % 4), y, 0, (y / 2 + f) % 3 ? R.water[5] : R.plaster[3]);
    },
  });

export const gazebo = (mirror: boolean): Sprite =>
  piece({
    key: "building.gazebo", size: [2, 2], height: 52, mirror,
    draw: (p) => {
      p.box(1, 1, 0, 31, 31, 3, R.stone, 3);
      for (const [x, y] of [[4, 4], [28, 4]]) p.post(x, y, 3, 30);
      p.box(5, 4, 3, 27, 9, 10, R.wood, 2);
      p.box(12, 14, 3, 20, 22, 10, R.wood, 2);
      for (const [x, y] of [[4, 28], [28, 28]]) p.post(x, y, 3, 30);
      p.hip(16, 16, 21, 21, 30, 16, "bark", 0, 2);
      p.turn(16, 16, 45, 49, (t) => 2 - t, R.wood, 2);
    },
  });

export const hut = (mirror: boolean): Sprite =>
  piece({
    key: "building.hut", size: [2, 2], height: 46, mirror, lamps: [[16, 28, 14, 22]],
    draw: (p) => {
      p.box(2, 2, 0, 30, 28, 22, R.wood, 1, (f, a, z) => {
        if (f === "top") return 0;
        if (a < 4 || a > 27) return R.bark[f === "left" ? 2 : 1];
        if (f === "left" !== p.mirror && a > 11 && a < 21 && z < 17) return a === 12 || a === 20 || z === 16 ? R.bark[2] : a === 18 && z === 8 ? R.lamp[1] : R.bark[a % 3 ? 1 : 0];
        if (f === "left" === p.mirror && a > 10 && a < 20 && z > 8 && z < 16) return a % 4 ? PAPER_LIT[1] : R.bark[1];
        return z % 4 === 0 ? R.wood[0] : 0;
      });
      p.gable(-2, 34, -2, 33, 21, 15, "board");
      for (let i = 0; i < 6; i++) p.box(24, 29 + (i % 2), i * 2, 30, 31 + (i % 2), i * 2 + 2, R.bark, 2);
    },
  });

/** Low red gate for rows on a shrine path. */
export const smallTorii = (mirror: boolean): Sprite =>
  piece({
    key: "building.smalltorii", size: [2, 1], height: 40, mirror,
    draw: (p) => {
      for (const x of [3, 26]) {
        p.box(x, 6, 0, x + 3, 9, 27, R.lacquer, 2);
        p.box(x, 6, 0, x + 3, 9, 4, R.tile, 1);
      }
      p.box(1, 7, 19, 31, 9, 22, R.lacquer, 2);
      p.box(-2, 6, 27, 34, 10, 30, R.lacquer, 2);
      p.box(-3, 5, 30, 35, 11, 32, R.tile, 2);
    },
  });

/** Great gate that stands in the water. */
export const seaTorii = (mirror: boolean): Sprite =>
  piece({
    key: "building.seatorii", size: [5, 2], height: 92, mirror, room: 12,
    draw: (p) => {
      for (const x of [13, 61]) {
        p.box(x, 3, 0, x + 4, 7, 30, R.lacquer, 2);
        p.box(x - 1, 12, 0, x + 6, 19, 64, R.lacquer, 2, (f, a, z) => (f !== "top" && z < 7 ? (z < 4 ? R.foliage[1] : R.lacquer[0]) : 0));
        p.box(x, 25, 0, x + 4, 29, 30, R.lacquer, 2);
        p.box(x + 1, 4, 22, x + 3, 28, 25, R.lacquer, 2);
      }
      p.box(6, 14, 46, 74, 17, 52, R.lacquer, 2);
      p.box(36, 13, 52, 44, 18, 62, R.wood, 3, (f, a) => (f !== "top" && a > 37 && a < 43 ? R.tile[0] : 0));
      for (let x = 0; x < 80; x++) {
        const up = Math.round((Math.abs(x - 40) / 42) ** 2.4 * 7);
        p.box(x, 12, 62 + up, x + 1, 19, 68 + up, R.lacquer, 2);
        p.box(x, 11, 68 + up, x + 1, 20, 71 + up, R.tile, 2);
      }
    },
  });

export const boathouse = (mirror: boolean): Sprite =>
  piece({
    key: "building.jetty", size: [4, 1], height: 16, mirror,
    draw: (p) => {
      for (const x of [4, 24, 44, 60]) for (const y of [2, 13]) p.box(x, y, 0, x + 2, y + 2, y > 8 ? 11 : 6, R.bark, 2);
      p.box(0, 1, 5, 64, 15, 7, R.wood, 2, (f, a, z) => (f === "top" ? (a % 5 === 0 ? R.wood[0] : hash(a >> 2, z >> 2, 21) > 0.7 ? R.wood[2] : 0) : 0));
      for (const x of [4, 24, 44, 60]) p.box(x, 13, 7, x + 2, 15, 11, R.bark, 2);
    },
  });


/** Open-fronted workshop of a craftsman: a board roof, a workbench and stacked timber. */
export const workshop = (mirror: boolean): Sprite =>
  piece({
    key: "building.workshop", size: [3, 2], height: 52, mirror, lamps: [[14, 28, 16, 26]],
    draw: (p) => {
      p.box(2, 2, 0, 46, 30, 3, R.stone, 3, masonry());
      p.box(4, 4, 3, 30, 26, 25, R.wood, 1, (f, a, z) => {
        if (f === "top") return 0;
        if (a < 6 || a > 27 || z > 22) return R.bark[f === "left" ? 2 : 1];
        if (f === "left" !== p.mirror) return a > 9 && a < 24 && z < 20 ? (a === 10 || a === 23 || z === 19 ? R.bark[2] : z > 9 && a % 4 ? PAPER_LIT[1] : R.bark[0]) : 0;
        return z % 5 === 0 ? R.wood[0] : 0;
      });
      p.post(44, 5, 3, 24);
      p.box(33, 8, 3, 43, 20, 10, R.wood, 2, (f, a) => (f === "top" ? 0 : a % 5 === 0 ? R.wood[0] : 0));
      p.turn(38, 12, 10, 14, () => 2, R.tile, 3);
      p.box(34, 16, 10, 42, 18, 12, R.stone, 3);
      for (let i = 0; i < 4; i++) p.box(33, 23 + (i % 2), 3 + i * 2, 45, 27 + (i % 2), 5 + i * 2, R.bark, i % 2 ? 3 : 2);
      p.post(44, 27, 3, 24);
      noren(p, 28, 9, 26, 16, 24, R.tile);
      p.gable(-1, 49, -2, 33, 24, 16, "board");
    },
  });

/** Raised storehouse for rice, on posts that keep the mice out. */
export const granary = (mirror: boolean): Sprite =>
  piece({
    key: "building.granary", size: [2, 2], height: 60, mirror,
    draw: (p) => {
      for (const [x, y] of [[5, 5], [26, 5], [5, 25], [26, 25]]) {
        p.box(x - 1, y - 1, 0, x + 3, y + 3, 2, R.stone, 3);
        p.box(x, y, 2, x + 2, y + 2, 11, R.bark, 2);
      }
      p.box(2, 2, 11, 30, 30, 13, R.wood, 2);
      p.box(5, 5, 13, 27, 27, 31, R.wood, 2, (f, a, z) => {
        if (f === "top") return 0;
        if (f === "left" !== p.mirror && a > 11 && a < 20 && z < 27) return a === 12 || a === 19 || z === 26 ? R.bark[2] : R.bark[1];
        return z % 3 === 0 ? R.wood[0] : a % 11 === 5 ? R.bark[2] : 0;
      });
      p.gable(-1, 33, -2, 34, 29, 20, "thatch");
      for (const x of [1, 29]) p.line([x, 14, 48], [x, 18, 56], R.bark[2]);
      for (let z = 0; z < 11; z += 2) p.box(13, 28 + Math.floor((10 - z) / 3), z, 18, 29 + Math.floor((10 - z) / 3), z + 1, R.wood, 3);
      for (const [x, y] of [[23, 31], [27, 30]]) p.turn(x, y, 0, 6, (t) => 3 - Math.abs(t - 0.5) * 1.5, R.sand, 2.5);
    },
  });
