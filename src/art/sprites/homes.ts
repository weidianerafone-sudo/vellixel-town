import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { PAPER_LIT, R } from "../palette";
import { isThatch, piece, type Face, type Pen, type RoofKind } from "../piece";
import { masonry, noren } from "./buildings";

/**
 * Houses, shops and workshops in many designs. Each is put together from walls, bays, roofs and things in the yard,
 * so that neighbours in a street seldom look alike. A design is named by its number and never changes.
 */

export type Ramp = readonly number[];
export const step = (ramp: Ramp, s: number, f: Face) => ramp[Math.max(0, Math.min(ramp.length - 1, s - (f === "right" ? 1 : 0)))];

export type WallKind = "wood" | "dark" | "plaster" | "ochre" | "red" | "grey" | "tiles" | "log";

/** A wall without openings. u runs along it and z up from its foot. */
function wall(kind: WallKind, f: Face, u: number, z: number, h: number): number {
  if (kind === "wood") return u % 5 === 0 ? step(R.wood, 0, f) : z % 11 === 10 ? step(R.bark, 2, f) : step(R.wood, hash(Math.floor(u / 5), z >> 3, 81) > 0.7 ? 2 : 1, f);
  if (kind === "dark") return u % 5 === 0 ? R.bark[0] : z % 10 === 9 ? step(R.bark, 3, f) : step(R.bark, 2, f);
  if (kind === "log") return z % 4 === 0 ? R.bark[1] : z % 4 === 3 ? step(R.wood, 3, f) : step(R.wood, 2, f);
  if (kind === "tiles" && z < h * 0.42) return (u + z) % 7 === 0 || (u - z + 70) % 7 === 0 ? step(R.stone, 4, f) : step(R.tile, 1, f);
  // Boards protect the foot of a plastered wall.
  if (kind !== "tiles" && z < h * 0.3) return u % 4 === 0 ? R.bark[1] : step(R.bark, 2, f);
  if (kind !== "tiles" && z === Math.ceil(h * 0.3)) return step(R.bark, 2, f);
  const [ramp, s]: [Ramp, number] = kind === "ochre" ? [R.sand, 3] : kind === "red" ? [R.earth, 3] : kind === "grey" ? [R.stone, 4] : [R.plaster, 3];
  return step(ramp, z > h - 5 ? s - 1 : s, f);
}

/**
 * One storey. Every letter is a bay of the front or the side:
 * d door, s paper doors, k lattice, w window, b wall, o open shop, g round window, m slits, h dark doorway, r rail of a balcony.
 */
export function storey(p: Pen, x0: number, y0: number, x1: number, y1: number, z0: number, h: number, kind: WallKind, front: string, side = "bw", trim: Ramp = R.bark, goods = 0): void {
  p.box(x0, y0, z0, x1, y1, z0 + h, R.wood, 1, (f, a, zz) => {
    if (f === "top") return 0;
    const isFront = (f === "left") !== p.mirror;
    const bays = isFront ? front : side;
    const width = (isFront ? x1 - x0 : y1 - y0) / bays.length;
    const u = a - (isFront ? x0 : y0);
    const z = zz - z0;
    const n = Math.min(bays.length - 1, Math.floor(u / width));
    const q = Math.floor(u - n * width);
    const last = u === (isFront ? x1 - x0 : y1 - y0) - 1;
    if (q === 0 || last || z >= h - 2) return step(trim, 2, f);
    const plain = wall(kind, f, u, z, h);
    const w = width - 1;
    switch (bays[n]) {
      case "d":
        if (z > h * 0.76) return z < h * 0.76 + 1 ? step(trim, 2, f) : plain;
        return q === Math.floor(w / 2) + 1 ? R.bark[0] : z > h * 0.36 ? (q % 3 ? PAPER_LIT[1] : step(R.wood, 1, f)) : z % 4 === 0 ? R.bark[1] : step(R.wood, 2, f);
      case "s":
        if (z < 2) return step(R.wood, 2, f);
        if (z > h * 0.8) return plain;
        return q % 4 === 0 || z % 5 === 1 ? step(R.wood, 1, f) : PAPER_LIT[(q + z) % 8 < 5 ? 2 : 1];
      case "k":
        if (z < 3 || z > h * 0.84) return plain;
        return q % 2 ? step(trim, 2, f) : z % 7 === 6 ? R.bark[1] : PAPER_LIT[1];
      case "w":
        if (z < h * 0.38 || z > h * 0.78 || q < w * 0.22 || q > w * 0.8) return plain;
        return z < h * 0.38 + 1 || z > h * 0.78 - 1 ? step(trim, 2, f) : q % 3 === 0 ? step(trim, 2, f) : PAPER_LIT[1];
      case "g": {
        const d = Math.hypot(q - w / 2 - 0.5, z - h * 0.55);
        return d > h * 0.24 ? plain : d > h * 0.24 - 1.3 ? step(trim, 2, f) : q % 3 === 0 || z % 4 === 0 ? step(R.wood, 1, f) : PAPER_LIT[2];
      }
      case "m":
        return z > h * 0.35 && z < h * 0.72 && q > 2 && q < w - 1 ? (q % 3 ? plain : R.bark[0]) : plain;
      case "o":
        if (z > h * 0.8) return plain;
        if (z < h * 0.3) return z >= h * 0.3 - 1 ? step(R.wood, 3, f) : q % 4 ? step(R.wood, 1, f) : step(R.wood, 0, f);
        if (z < h * 0.5) return hash(q >> 1, z >> 1, 90 + goods) > 0.35 ? [R.lacquer, R.lamp, R.foliage, R.sakura, R.sand, R.tile][Math.floor(hash(Math.floor(q / 4), n, goods) * 6)][2] : R.bark[1];
        return z > h * 0.6 && q % 5 < 2 ? R.bark[1] : R.bark[0];
      case "h":
        return z > h * 0.76 ? plain : q < 2 ? step(trim, 3, f) : R.bark[0];
      default:
        return plain;
    }
  });
}

/** Thin roof over the way in, leaning on the front wall. */
export function eave(p: Pen, x0: number, x1: number, y0: number, y1: number, z: number, kind: RoofKind): void {
  const d = y1 - y0;
  const flat = kind === "tile" ? R.tile : kind === "ink" ? [R.bark[0], ...R.tile] : kind === "clay" ? [...R.earth, R.wood[3]] : kind === "copper" ? R.water : kind === "slate" ? R.stone : kind === "red" ? [...R.lacquer, R.lamp[0]] : isThatch(kind) ? [R.wood[0], R.bark[3], R.wood[2], R.sand[1], R.sand[2]] : [R.bark[1], ...R.wood];
  p.field(x0, x1, y0, y1, (_x, y) => z + (1 - (y - y0) / d) * d * 0.5, 2, (x, y, down) => (down ? flat[0] : y > y1 - 2 ? flat[4] : (x + 60) % 5 === 0 ? flat[1] : flat[(x + 60) % 5 === 1 ? 3 : 2]));
  p.cast(x0, y0, z, x1, y1, z + 3);
}

type Shape = "along" | "across" | "hip" | "fine";
/** A roof over walls, with its gables filled in. It stands out by `o` on every side. */
export function roof(p: Pen, shape: Shape, x0: number, y0: number, x1: number, y1: number, z: number, rise: number, kind: RoofKind, w: WallKind = "plaster", o = 4): void {
  const [a, b, c, d] = [x0 - o, x1 + o, y0 - o, y1 + o];
  const low = z - 2;
  const gable: Ramp = w === "ochre" ? R.sand : w === "red" ? R.earth : w === "wood" || w === "log" ? R.wood : w === "dark" ? R.bark : w === "grey" ? R.stone : R.plaster;
  const tone = w === "wood" || w === "dark" ? 1 : w === "log" ? 2 : 3;
  if (shape === "along") {
    p.gableWall(x1, y0, y1, z, low, rise, [c, d], gable, tone);
    p.gable(a, b, c, d, low, rise, kind);
  } else if (shape === "across") {
    p.gableFront(y1, x0, x1, z, low, rise, [a, b], (x, q) => {
      const mid = (x0 + x1) / 2;
      const f = p.mirror ? "right" : "left";
      if (Math.abs(x + 0.5 - mid) < 1.2 || q === z + 3) return step(R.bark, 2, f);
      return step(gable, tone, f);
    });
    p.gableY(a, b, c, d, low, rise, kind);
  } else if (shape === "hip") p.hipped(a, b, c, d, low, rise, kind);
  else {
    // A gable sits on top of a roof that slopes to all sides.
    p.hipped(a, b, c, d, low, rise, kind, 0.5, 3);
    const [wide, deep] = [b - a, d - c];
    const k = Math.min(wide, deep) * 0.24;
    const mid = low + rise * 0.42;
    if (wide >= deep) {
      p.gableWall(Math.round(b - k - 2), Math.round(c + k), Math.round(d - k), mid, mid, rise * 0.62, [c + k, d - k], gable, 2);
      p.gable(Math.round(a + k), Math.round(b - k), Math.round(c + k), Math.round(d - k), mid, rise * 0.62, kind);
    } else {
      p.gableFront(Math.round(d - k - 2), Math.round(a + k), Math.round(b - k), mid, mid, rise * 0.62, [a + k, b - k], () => step(gable, 2, p.mirror ? "right" : "left"));
      p.gableY(Math.round(a + k), Math.round(b - k), Math.round(c + k), Math.round(d - k), mid, rise * 0.62, kind);
    }
  }
}

// Things around a house

export const CLOTHS: Ramp[] = [R.tile, R.lacquer, R.foliage, R.earth, R.sakura, R.water, R.stone];

export const lamp = (p: Pen, x: number, y: number, z: number, red = false) =>
  p.turn(x, y, z, z + 8, (t) => (t < 0.12 || t > 0.88 ? 1.4 : 2.4), PAPER_LIT, 1.3, (t, f) => (t < 0.12 || t > 0.88 ? R.bark[0] : red ? R.lacquer[f < 0.2 ? 3 : 2] : 0));
export const barrel = (p: Pen, x: number, y: number, z = 0, h = 8) => p.turn(x, y, z, z + h, (t) => 3 + Math.sin(t * Math.PI) * 0.5, R.wood, 2.3, (t) => (Math.abs(t - 0.25) < 0.08 || Math.abs(t - 0.75) < 0.08 ? R.bark[1] : 0));
export const pot = (p: Pen, x: number, y: number, v = 0) => {
  p.turn(x, y, 0, 4, (t) => 1.8 + t, R.earth, 2.4);
  p.turn(x, y, 4, 10, (t) => 3.2 * Math.sin(Math.PI * (0.25 + t * 0.7)), v % 3 === 1 ? R.sakura : R.foliage, 2.6);
};
export const shrub = (p: Pen, x: number, y: number, r: number, ramp: Ramp = R.foliage, z = 0) =>
  p.turn(x, y, z, z + Math.round(r * 1.5), (t) => r * Math.sqrt(Math.max(0.1, 1 - (t * 1.1 - 0.15) ** 2)), ramp, 2.4, (t, f) => (hash(Math.round(f * 7), Math.round(t * 9), Math.round(x + y)) > 0.72 ? ramp[Math.min(ramp.length - 1, 3)] : 0));
/** Small tree of the garden: clipped pine, maple or cherry. */
export const tree = (p: Pen, x: number, y: number, v: number, z = 0) => {
  p.turn(x, y, z, z + 12, () => 1.2, R.bark, 2);
  const ramp = [R.foliage, R.maple, R.sakura][v % 3];
  if (v % 3 === 0) for (const [dx, dz, r] of [[-3, 10, 4.5], [3, 15, 4], [0, 20, 3.4]]) shrub(p, x + dx, y - dx * 0.4, r, ramp, z + dz);
  else for (const [dx, dy, dz, r] of [[0, -3, 11, 6], [-4, 2, 12, 5], [4, 1, 13, 5.5], [0, 0, 18, 5]]) shrub(p, x + dx, y + dy, r, ramp, z + dz);
};
export const logs = (p: Pen, x0: number, x1: number, y: number, n: number, z = 0) => {
  for (let i = 0; i < n; i++) p.box(x0 + (i % 2), y, z + i * 2, x1 - (i % 2), y + 3, z + i * 2 + 2, R.bark, i % 2 ? 3 : 2);
};
export const bales = (p: Pen, x: number, y: number) => {
  for (const [dx, dy, z] of [[0, 0, 0], [6, 0, 0], [3, 0, 5]]) p.turn(x + dx, y + dy, z, z + 5, (t) => 3.2 - Math.abs(t - 0.5), R.sand, 2.6, (t) => (Math.abs(t - 0.5) < 0.12 ? R.wood[1] : 0));
};
export const stoneLamp = (p: Pen, x: number, y: number) => {
  p.turn(x, y, 0, 8, (t) => (t < 0.2 ? 2.6 : 1.2), R.stone, 3);
  p.turn(x, y, 8, 12, () => 2.4, PAPER_LIT, 1.2, (t, f) => (Math.abs(f) > 0.7 ? R.stone[1] : 0));
  p.turn(x, y, 12, 16, (t) => 3.6 * (1 - t) + 0.6, R.stone, 3);
};
export const washing = (p: Pen, x0: number, x1: number, y: number, v: number) => {
  p.post(x0, y, 0, 18, R.crop, 1);
  p.post(x1, y, 0, 18, R.crop, 1);
  p.box(x0, y, 16, x1, y + 1, 17, R.wood, 2);
  for (let i = 0, x = x0 + 2; x + 5 < x1; i++, x += 7) p.cloth(y + 1, x, x + 5, 7 + (i % 2) * 2, 16, (u, z) => (z === 0 ? CLOTHS[(v + i) % 7][1] : u === 0 ? CLOTHS[(v + i) % 7][3] : CLOTHS[(v + i) % 7][2]));
};
type Fence = "bamboo" | "board" | "white" | "hedge" | "stone";
/** A fence along the front (axis x) or the right side (axis y) of a plot. */
export const fence = (p: Pen, kind: Fence, axis: "x" | "y", at: number, from: number, to: number) => {
  const [w, h, ramp, s]: [number, number, Ramp, number] = { bamboo: [1, 9, R.crop, 1], board: [1, 11, R.wood, 1], white: [3, 11, R.plaster, 3], hedge: [4, 8, R.foliage, 2], stone: [4, 6, R.stone, 3] }[kind] as never;
  const paint = (f: Face, a: number, z: number) => {
    if (f === "top") return kind === "hedge" && hash(a, z, 5) > 0.6 ? R.foliage[4] : 0;
    if (kind === "bamboo") return a % 3 === 0 || z === 3 || z === 7 ? 0 : z < 8 ? step(R.bark, 1, f) : 0;
    if (kind === "board") return a % 4 === 0 ? R.bark[1] : 0;
    if (kind === "white") return z < 4 ? step(R.stone, 2, f) : 0;
    if (kind === "hedge") return hash(a >> 1, z >> 1, 6) > 0.65 ? step(R.foliage, 3, f) : 0;
    return masonry(5)(f, a, z);
  };
  const box = (z0: number, z1: number, o: number, r: Ramp, q: number, k?: typeof paint) => (axis === "x" ? p.box(from, at - o, z0, to, at + w + o, z1, r, q, k) : p.box(at - o, from, z0, at + w + o, to, z1, r, q, k));
  box(0, h, 0, ramp, s, paint);
  if (kind === "white") box(h, h + 2, 1, R.tile, 2);
};
/** Trodden ground of a plot. */
export const yard = (p: Pen, x1: number, y1: number, kind: number) =>
  p.field(2, x1 - 2, 2, y1 - 2, () => 1, 1, (x, y) => {
    const n = hash(x >> 1, y >> 1, 41);
    return kind === 0 ? R.sand[n > 0.8 ? 2 : 1] : kind === 1 ? R.grass[n > 0.75 ? 4 : n < 0.15 ? 2 : 3] : (y + (n > 0.9 ? 1 : 0)) % 3 ? R.stone[4] : R.stone[3];
  });

export const ROOFS: RoofKind[] = ["tile", "clay", "ink", "copper", "slate", "red"];
export const POOR: RoofKind[] = ["board", "thatch", "grey", "bark", "moss", "straw"];
export const WALLS: WallKind[] = ["plaster", "wood", "ochre", "dark", "red", "grey", "tiles"];

export const draw = (key: string, size: [number, number], height: number, mirror: boolean, lamps: [number, number, number, number][], fn: (p: Pen, frame: number) => void, more: { frames?: number; fps?: number; room?: number } = {}): Sprite => piece({ key, size, height, mirror, lamps, draw: fn, ...more });

/** Small homes of two by two tiles. */
export function hutOf(v: number, mirror: boolean): Sprite {
  const kind = POOR[(v * 5 + Math.floor(v / 6)) % 6];
  const w = (["wood", "dark", "ochre", "plaster", "log", "red", "grey"] as WallKind[])[(v * 3 + Math.floor(v / 6)) % 7];
  const plan = v % 6;
  return draw("building.hut", [2, 2], 48, mirror, [[14, 28, 12, 22]], (p) => {
    const front = ["bd", "dw", "wd", "ds", "sd", "kd"][(v + plan) % 6];
    if (plan === 0) {
      storey(p, 3, 3, 29, 26, 0, 19, w, front, "bw");
      roof(p, "along", 3, 3, 29, 26, 19, 15, kind, w, 3);
      barrel(p, 26, 29);
    } else if (plan === 1) {
      storey(p, 4, 3, 27, 27, 0, 19, w, front, "wb");
      roof(p, "across", 4, 3, 27, 27, 19, 16, kind, w, 3);
      logs(p, 28, 31, 12, 4);
    } else if (plan === 2) {
      storey(p, 3, 3, 28, 27, 0, 18, w, front, "w");
      roof(p, "hip", 3, 3, 28, 27, 18, 17, kind, w, 4);
      pot(p, 29, 30, v);
    } else if (plan === 3) {
      // A small house with a garden bed in front.
      yard(p, 32, 32, v % 2);
      storey(p, 3, 3, 29, 20, 0, 18, w, front, "b");
      roof(p, "along", 3, 3, 29, 20, 18, 12, kind, w, 3);
      for (let i = 0; i < 4; i++) shrub(p, 6 + i * 6, 27, 2.4, i % 2 ? R.crop : R.foliage);
    } else if (plan === 4) {
      storey(p, 3, 3, 20, 28, 0, 18, w, "d", "wb");
      roof(p, "across", 3, 3, 20, 28, 18, 12, kind, w, 3);
      p.box(24, 5, 0, 30, 17, 9, R.wood, 1);
      eave(p, 23, 32, 3, 20, 10, kind);
      washing(p, 24, 31, 26, v);
    } else {
      storey(p, 3, 3, 29, 23, 0, 18, w, front, "bw");
      roof(p, "along", 3, 3, 29, 23, 18, 14, kind, w, 3);
      eave(p, 2, 30, 23, 31, 13, kind);
      p.post(4, 29, 0, 13);
      p.post(27, 29, 0, 13);
      bales(p, 9, 27);
    }
  });
}

/** Long houses for several families, three by two tiles. */
export function rowhouse(v: number, mirror: boolean): Sprite {
  const kind = [...POOR, ...ROOFS][(v * 5 + Math.floor(v / 4)) % 12];
  const w = WALLS[(v * 2 + 1) % 7];
  const plan = v % 4;
  return draw("building.rowhouse", [3, 2], 58, mirror, [[12, 28, 12, 20], [36, 28, 12, 20]], (p) => {
    p.box(2, 2, 0, 46, 27, 2, R.stone, 2);
    const front = ["dwdwdw", "wddwwd", "dkdkdk", "kdwwdk"][plan];
    if (plan === 3) {
      storey(p, 4, 4, 44, 24, 2, 16, w, front, "bw");
      eave(p, 1, 47, 24, 30, 15, kind);
      storey(p, 4, 6, 44, 22, 18, 12, w, "mwmwm", "w");
      roof(p, "along", 4, 6, 44, 22, 30, 12, kind, w, 4);
    } else {
      storey(p, 4, 4, 44, 25, 2, 17, w, front, plan === 1 ? "w" : "bw");
      roof(p, plan === 1 ? "hip" : "along", 4, 4, 44, 25, 19, 14, kind, w, 4);
    }
    if (v % 3 === 0) washing(p, 4, 26, 29, v);
    else if (v % 3 === 1) for (const x of [8, 24, 40]) barrel(p, x, 29, 0, 6);
    else for (const x of [5, 21, 41]) pot(p, x, 29, v + x);
  });
}

/** Family homes of four by three tiles, with a bit of garden. */
export function cottageOf(v: number, mirror: boolean): Sprite {
  const thatch = v % 3 === 0;
  const kind = thatch ? (["thatch", "straw", "moss"] as const)[(v / 3) % 3] : ROOFS[(v * 5) % 6];
  const w = WALLS[(v * 3) % 7];
  const plan = v % 5;
  const edge = (["bamboo", "hedge", "board", "stone", "white"] as Fence[])[(v * 2) % 5];
  return draw("building.cottage", [4, 3], 76, mirror, [[28, 34, 14, 30]], (p) => {
    yard(p, 64, 48, (v >> 1) % 3 === 2 ? 0 : 1);
    if (plan === 0) {
      // One long house behind a fence.
      p.box(5, 4, 0, 54, 33, 3, R.stone, 3);
      storey(p, 7, 6, 52, 30, 3, 20, w, "wsssd", "bw");
      roof(p, "along", 7, 6, 52, 30, 23, thatch ? 22 : 15, kind, w, 5);
      tree(p, 58, 40, v >> 1);
      fence(p, edge, "x", 43, 4, 24);
      fence(p, edge, "x", 43, 34, 60);
    } else if (plan === 1) {
      // Two wings at a right angle.
      storey(p, 6, 5, 58, 25, 2, 19, w, "bwssw", "w");
      roof(p, "along", 6, 5, 58, 25, 21, 15, kind, w, 4);
      storey(p, 8, 20, 30, 42, 2, 19, w, "kd", "ws");
      roof(p, "across", 8, 20, 30, 42, 21, 14, kind, w, 4);
      stoneLamp(p, 42, 40);
      shrub(p, 54, 36, 5, R.sakura);
      shrub(p, 57, 43, 4);
    } else if (plan === 2) {
      // Upper floor over a wide lower one.
      storey(p, 6, 5, 56, 36, 2, 17, w, "bwdsw", "wb");
      p.hipped(1, 61, 0, 42, 17, 13, kind, 0.5);
      storey(p, 14, 9, 48, 28, 24, 14, w === "wood" ? "plaster" : w, "wkw", "w");
      roof(p, "along", 14, 9, 48, 28, 38, 14, kind, w, 5);
      pot(p, 10, 44, v);
      pot(p, 48, 44, v + 1);
    } else if (plan === 3) {
      storey(p, 6, 5, 44, 34, 2, 20, w, "kdsw", "gb");
      roof(p, "fine", 6, 5, 44, 34, 22, 24, kind, w, 5);
      // A store beside the house.
      storey(p, 50, 8, 61, 26, 0, 15, "wood", "h", "b");
      roof(p, "across", 50, 8, 61, 26, 15, 7, "board", "wood", 2);
      logs(p, 50, 61, 32, 4);
      fence(p, edge, "x", 43, 4, 18);
    } else {
      storey(p, 14, 5, 57, 36, 2, 20, w, "wdww", "bs");
      roof(p, "hip", 14, 5, 57, 36, 22, thatch ? 24 : 18, kind, w, 5);
      tree(p, 6, 38, v >> 1);
      fence(p, edge, "x", 43, 12, 30);
      barrel(p, 56, 42);
    }
  });
}

/** Neat homes of three by three tiles. */
export function houseOf(v: number, mirror: boolean): Sprite {
  const kind = [...ROOFS, "thatch", "bark"][(v * 3) % 8] as RoofKind;
  const w = WALLS[(v * 5 + 2) % 7];
  const plan = v % 6;
  const edge = (["hedge", "white", "bamboo", "board"] as Fence[])[v % 4];
  return draw("building.house", [3, 3], 84, mirror, [[22, 36, 14, 28]], (p) => {
    yard(p, 48, 48, v % 3);
    if (plan === 0) {
      storey(p, 6, 5, 42, 34, 2, 19, w, "wdsw", "ws");
      roof(p, "fine", 6, 5, 42, 34, 21, 21, kind, w, 4);
      shrub(p, 8, 42, 4);
      stoneLamp(p, 38, 42);
    } else if (plan === 1) {
      storey(p, 6, 5, 36, 38, 2, 18, w, "kdk", "bwb");
      eave(p, 3, 39, 38, 45, 15, kind);
      storey(p, 6, 5, 36, 36, 20, 15, w === "wood" ? "ochre" : w, "wgw", "wk");
      roof(p, "across", 6, 5, 36, 36, 35, 18, kind, w, 4);
      tree(p, 43, 38, v >> 1);
    } else if (plan === 2) {
      storey(p, 5, 5, 43, 24, 2, 18, w, "swws", "g");
      roof(p, "along", 5, 5, 43, 24, 20, 13, kind, w, 4);
      storey(p, 26, 20, 43, 40, 2, 18, w, "d", "sw");
      roof(p, "across", 26, 20, 43, 40, 20, 11, kind, w, 3);
      tree(p, 13, 36, v >> 1);
      fence(p, edge, "x", 43, 3, 22);
    } else if (plan === 3) {
      // A tower room to look over the roofs.
      storey(p, 5, 6, 43, 36, 2, 17, w, "wsd", "wb");
      p.hipped(0, 48, 1, 42, 17, 13, kind, 0.55);
      storey(p, 13, 11, 33, 28, 24, 13, "plaster", "ww", "w");
      p.hipped(8, 38, 6, 33, 36, 12, kind);
      barrel(p, 42, 42);
      pot(p, 7, 43, v);
    } else if (plan === 4) {
      storey(p, 5, 5, 40, 34, 2, 21, w, "dww", "wm");
      roof(p, "along", 5, 5, 40, 34, 23, 20, kind, w, 4);
      eave(p, 5, 18, 34, 42, 16, kind);
      p.post(6, 40, 0, 16);
      p.post(16, 40, 0, 16);
      washing(p, 24, 46, 42, v);
    } else {
      storey(p, 4, 14, 44, 38, 2, 18, w, "wsdsw", "bw");
      roof(p, "hip", 4, 14, 44, 38, 20, 16, kind, w, 4);
      for (const x of [6, 14, 34, 42]) shrub(p, x, 43, 3, x % 4 ? R.sakura : R.foliage);
    }
  });
}

/** Town houses of three by four tiles, narrow and deep, two or three floors high. */
export function townhouseOf(v: number, mirror: boolean): Sprite {
  const kind = ROOFS[(v * 5 + 1 + Math.floor(v / 6)) % 6];
  const w = WALLS[(v * 2) % 7];
  const up = (["plaster", "ochre", "red", "plaster", "grey", "dark", "tiles"] as WallKind[])[(v * 3) % 7];
  const cloth = CLOTHS[(v * 4) % 7];
  const plan = v % 6;
  return draw("building.townhouse", [3, 4], 104, mirror, [[24, 62, 16, 32]], (p) => {
    p.box(2, 2, 0, 46, 60, 3, R.stone, 3);
    if (plan === 0) {
      storey(p, 4, 4, 44, 55, 3, 20, w, "kdkk", "bwbw");
      eave(p, 1, 47, 55, 63, 20, kind);
      storey(p, 4, 6, 44, 52, 23, 18, up, "mmwm", "wbw");
      roof(p, "along", 4, 6, 44, 52, 41, 21, kind, up, 4);
    } else if (plan === 1) {
      storey(p, 4, 4, 44, 55, 3, 20, w, "wdkw", "bwbw");
      eave(p, 1, 47, 55, 63, 20, kind);
      storey(p, 4, 6, 44, 52, 23, 18, up, "wgw", "wbk");
      roof(p, "across", 4, 6, 44, 52, 41, 21, kind, up, 4);
    } else if (plan === 2) {
      // Three floors, each smaller than the one below.
      storey(p, 4, 4, 44, 56, 3, 18, w, "kdk", "wbwb");
      p.hipped(0, 48, 0, 61, 19, 14, kind, 0.4);
      storey(p, 8, 9, 40, 50, 25, 15, up, "wsw", "wbw");
      p.hipped(3, 45, 4, 56, 38, 13, kind, 0.4);
      storey(p, 13, 15, 35, 42, 44, 14, up, "kk", "kk");
      roof(p, "across", 13, 15, 35, 42, 58, 14, kind, up, 5);
    } else if (plan === 3) {
      // Balcony over the street.
      storey(p, 4, 4, 44, 52, 3, 20, w, "sdss", "wbwb");
      storey(p, 4, 6, 44, 46, 23, 18, up, "ssss", "wbw");
      p.box(2, 46, 22, 46, 57, 24, R.wood, 2);
      p.post(4, 55, 0, 22);
      p.post(43, 55, 0, 22);
      p.box(2, 55, 24, 46, 57, 32, R.lacquer, 2, (f, a, z) => (f === "top" ? 0 : z > 30 || z < 26 || a % 5 < 2 ? 0 : (f === "left") !== p.mirror ? PAPER_LIT[0] : R.lacquer[0]));
      roof(p, "along", 4, 6, 44, 50, 41, 20, kind, up, 5);
      lamp(p, 14, 58, 12, true);
      lamp(p, 32, 58, 12, true);
    } else if (plan === 4) {
      storey(p, 4, 4, 44, 55, 3, 22, "tiles", "wdw", "bwbb");
      eave(p, 6, 42, 55, 62, 20, kind);
      storey(p, 4, 4, 44, 55, 25, 17, "plaster", "gwg", "wbw");
      roof(p, "fine", 4, 4, 44, 55, 42, 24, kind, "plaster", 4);
    } else {
      // House at the street, garden court and a second house behind.
      storey(p, 5, 4, 43, 22, 3, 28, up, "wwww", "w");
      roof(p, "along", 5, 4, 43, 22, 31, 14, kind, up, 4);
      tree(p, 38, 30, v >> 2, 3);
      fence(p, "white", "y", 41, 24, 40);
      storey(p, 4, 38, 44, 56, 3, 20, w, "kdkk", "bw");
      roof(p, "along", 4, 38, 44, 56, 23, 13, kind, w, 4);
    }
    if (plan !== 3 && plan !== 2) noren(p, 57, 16, 25, 13, 21, cloth);
    if (v % 4 === 1) lamp(p, 6, 61, 10, v % 8 > 4);
    if (v % 4 === 2) pot(p, 42, 61, v);
  });
}

/** Houses of rich families: four by four tiles with wall, gate and garden. */
export function villaOf(v: number, mirror: boolean): Sprite {
  const kind = ([...ROOFS, "bark", "thatch"] as RoofKind[])[(v * 3 + Math.floor(v / 8)) % 8];
  const w = WALLS[(v * 5) % 7];
  const plan = v % 4;
  const edge = (["white", "hedge", "board", "white", "stone"] as Fence[])[v % 5];
  return draw("building.villa", [4, 4], 86, mirror, [[26, 36, 14, 34], [40, 58, 6, 20]], (p) => {
    yard(p, 64, 64, v % 2 ? 2 : 1);
    if (plan === 0) {
      storey(p, 7, 6, 56, 34, 3, 20, w, "wssdsw", "wsw");
      roof(p, "fine", 7, 6, 56, 34, 23, 25, kind, w, 5);
    } else if (plan === 1) {
      storey(p, 6, 6, 40, 30, 3, 19, w, "ssds", "w");
      p.hipped(1, 45, 1, 35, 20, 13, kind, 0.5);
      storey(p, 11, 9, 35, 25, 28, 14, "plaster", "kwk", "g");
      roof(p, "fine", 11, 9, 35, 25, 42, 15, kind, "plaster", 5);
      storey(p, 40, 10, 58, 44, 3, 17, w, "s", "wsw");
      roof(p, "across", 40, 10, 58, 44, 20, 12, kind, w, 4);
    } else if (plan === 2) {
      storey(p, 6, 5, 58, 22, 3, 18, w, "wsswss", "g");
      roof(p, "along", 6, 5, 58, 22, 21, 13, kind, w, 4);
      storey(p, 6, 18, 24, 48, 3, 18, w, "dk", "sws");
      roof(p, "across", 6, 18, 24, 48, 21, 12, kind, w, 4);
    } else {
      storey(p, 10, 5, 54, 36, 3, 20, w, "wsdsw", "wsw");
      roof(p, "hip", 10, 5, 54, 36, 23, 22, kind, w, 6);
      p.box(27, 17, 42, 37, 24, 47, R.bark, 2);
      p.gable(24, 40, 14, 27, 46, 6, kind);
    }
    // Pond with a rim of stones, or a raked bed.
    const [cx, cy] = plan === 2 ? [42, 42] : [46, 50];
    p.field(cx - 11, cx + 11, cy - 8, cy + 8, () => 1, 1, (x, y) => {
      const d = ((x - cx) / 11) ** 2 + ((y - cy) / 8) ** 2 + (hash(x >> 2, y >> 2, v) - 0.5) * 0.3;
      return d > 1 ? 0 : d > 0.72 ? R.stone[3] : v % 2 ? R.stone[(x + y) % 4 ? 4 : 2] : R.water[d < 0.3 ? 2 : 3];
    });
    if (v % 2 === 0) p.box(cx - 2, cy - 9, 2, cx + 2, cy + 9, 4, R.lacquer, 2);
    tree(p, plan === 2 ? 56 : 14, plan === 2 ? 34 : 48, v >> 1);
    stoneLamp(p, plan === 2 ? 32 : 28, 50);
    shrub(p, 56, 40, 4, v % 3 ? R.foliage : R.sakura);
    fence(p, edge, "y", 60, 4, 60);
    fence(p, edge, "x", 60, 3, 25);
    fence(p, edge, "x", 60, 39, 63);
    // The gate has a small roof of its own.
    p.box(25, 60, 0, 28, 63, 16, R.bark, 2);
    p.box(36, 60, 0, 39, 63, 16, R.bark, 2);
    p.gable(22, 42, 57, 66, 15, 6, kind);
  });
}

const SIGNS: ((p: Pen, x: number, y: number, z: number, c: Ramp) => void)[] = [
  (p, x, y, z, c) => p.box(x, y, z, x + 3, y + 5, z + 11, c, 2, (f, _a, q) => (f !== "top" && (q - z) % 4 === 2 ? R.plaster[3] : 0)),
  (p, x, y, z) => lamp(p, x + 1, y + 2, z, true),
  (p, x, y, z) => lamp(p, x + 1, y + 2, z),
  (p, x, y, z, c) => p.cloth(y + 3, x, x + 5, z - 4, z + 12, (u, q) => (u === 0 ? c[3] ?? c[2] : Math.hypot(u - 2.5, q - 9) < 2 ? R.plaster[3] : c[2])),
];

/** Stalls of two by one tiles. */
export function stall(v: number, mirror: boolean): Sprite {
  const c = [R.lacquer, R.tile, R.foliage, R.earth, R.water, R.lamp, R.stone][v % 7];
  const plan = v % 4;
  const goods = [R.lacquer, R.lamp, R.foliage, R.sakura, R.sand, R.crop, R.water];
  return draw("building.market", [2, 1], 42, mirror, plan === 2 ? [[4, 14, 18, 18]] : [], (p) => {
    for (const x of [2, 30]) p.post(x, 2, 0, 30);
    if (plan === 1) for (let i = 0; i < 2; i++) p.box(2, 3 + i * 5, 0, 30, 8 + i * 5, 12 - i * 5, R.wood, 2, (f, a) => (f !== "top" && a % 6 === 0 ? R.wood[0] : 0));
    else p.box(2, 3, 0, 30, 13, plan === 3 ? 6 : 9, plan === 2 ? R.lacquer : R.wood, 2, (f, a) => (f !== "top" && a % 7 === 0 ? R.bark[1] : 0));
    const z = plan === 1 ? 12 : plan === 3 ? 6 : 9;
    for (let i = 0; i < 6; i++) {
      const g = goods[(i + v * 2) % 7];
      const x = 5 + i * 4.4;
      if (v % 3 === 0) p.turn(x, 6, z, z + 6, (t) => 1.8 - Math.abs(t - 0.4), g, 2.2);
      else if (v % 3 === 1) for (const dy of [0, 4]) p.turn(x, 5 + dy, z - (plan === 1 && dy ? 5 : 0), z + 3 - (plan === 1 && dy ? 5 : 0), () => 1.7, g, 2.4);
      else p.box(x - 1.5, 4, z, x + 1.5, 9, z + 2 + (i % 3) * 2, g, 2);
    }
    for (const x of [2, 30]) p.post(x, 14, 0, 28);
    if (plan === 0 || plan === 2) {
      p.cast(-1, -1, 30, 33, 17, 34);
      p.field(-1, 33, -1, 17, (_x, y) => 34 - y * 0.42, 2, (x, y, d) => (d ? c[0] : plan === 2 ? (y > 13 ? c[1] : Math.hypot(x - 16, y - 7) < 4 ? R.plaster[3] : c[2]) : Math.floor((x + 1) / (3 + (v % 3))) % 2 ? R.plaster[y > 15 ? 1 : 3] : c[Math.min(2, y > 15 ? 1 : 2)]));
      if (plan === 2) lamp(p, 4, 16, 16, true);
    } else if (plan === 1) p.gable(-1, 33, -1, 18, 28, 9, POOR[v % 6]);
    else {
      // A great paper umbrella.
      p.cast(4, -4, 28, 28, 20, 34);
      for (let i = 0; i < 9; i++) p.turn(16, 8, 27 + i, 28 + i, () => 14 * (1 - i / 9.5), c, 2, (_t, f) => (i === 3 ? R.plaster[3] : Math.abs(((f + 1) * 4) % 1 - 0.5) < 0.1 ? c[1] : 0));
    }
  });
}

/** Small shops of two by two tiles. */
export function shopOf(v: number, mirror: boolean): Sprite {
  const kind = [...ROOFS, ...POOR][(v * 5) % 12];
  const w = WALLS[(v * 3 + 1) % 7];
  const c = CLOTHS[(v * 2) % 7];
  const plan = v % 5;
  return draw("building.ramen", [2, 2], 66, mirror, [[16, 28, 14, 28], [2, 30, 12, 16]], (p) => {
    if (plan === 0) {
      storey(p, 3, 3, 29, 24, 0, 20, w, "oo", "bw", R.bark, v);
      noren(p, 26, 3, 29, 12, 20, c);
      roof(p, "along", 3, 3, 29, 24, 20, 13, kind, w, 4);
    } else if (plan === 1) {
      storey(p, 3, 3, 29, 26, 0, 17, w, "od", "w", R.bark, v);
      eave(p, 0, 32, 26, 31, 14, kind);
      storey(p, 3, 4, 29, 24, 17, 14, "plaster", "wgw", "w");
      roof(p, "across", 3, 4, 29, 24, 31, 14, kind, "plaster", 4);
      noren(p, 28, 3, 15, 9, 15, c);
    } else if (plan === 2) {
      storey(p, 3, 3, 29, 23, 0, 20, w, "ko", "g", R.bark, v);
      roof(p, "hip", 3, 3, 29, 23, 20, 15, kind, w, 5);
      p.box(4, 26, 0, 27, 31, 5, R.lacquer, 2, (f, a) => (f !== "top" && a % 6 === 0 ? R.bark[1] : 0));
    } else if (plan === 3) {
      storey(p, 3, 3, 27, 25, 0, 21, w, "hoo", "wb", R.lacquer, v);
      noren(p, 27, 3, 27, 13, 21, c);
      roof(p, "across", 3, 3, 27, 25, 21, 15, kind, w, 4);
      for (const x of [8, 17]) p.turn(x, 30, 0, 6, (t) => (t > 0.7 ? 2.6 : 1), R.wood, 2);
    } else {
      storey(p, 3, 3, 29, 20, 0, 19, w, "kho", "b", R.bark, v);
      roof(p, "along", 3, 3, 29, 20, 19, 12, kind, w, 3);
      for (const x of [3, 28]) p.post(x, 30, 0, 14);
      p.field(1, 31, 20, 32, (_x, y) => 19 - (y - 20) * 0.35, 2, (x, _y, d) => (d ? c[0] : (x >> 2) % 2 ? R.plaster[3] : c[2]));
      barrel(p, 7, 28, 0, 6);
      barrel(p, 24, 28, 0, 6);
    }
    SIGNS[v % 4](p, plan === 1 ? 28 : 1, 27, plan === 4 ? 6 : 10, c);
  });
}

/** Large shops, inns and teahouses of three by three tiles. */
export function innOf(v: number, mirror: boolean): Sprite {
  const kind = ([...ROOFS, "thatch", "bark"] as RoofKind[])[(v * 5) % 8];
  const w = WALLS[(v * 4 + 1) % 7];
  const c = CLOTHS[(v * 3 + 1) % 7];
  const plan = v % 6;
  return draw("building.teahouse", [3, 3], 100, mirror, [[22, 44, 14, 32], [40, 46, 16, 18]], (p) => {
    p.box(2, 2, 0, 46, 46, 2, R.stone, 3);
    if (plan === 0) {
      storey(p, 4, 4, 44, 40, 2, 19, w, "oohk", "bwb", R.bark, v);
      eave(p, 1, 47, 40, 47, 18, kind);
      storey(p, 4, 6, 44, 38, 21, 17, "plaster", "kwwk", "wk");
      roof(p, "along", 4, 6, 44, 38, 38, 19, kind, "plaster", 4);
    } else if (plan === 1) {
      storey(p, 4, 4, 44, 40, 2, 18, w, "shs", "sw");
      p.hipped(-1, 49, -1, 46, 18, 13, kind, 0.4);
      storey(p, 9, 8, 39, 34, 24, 15, "plaster", "sss", "ss", R.lacquer);
      p.hipped(4, 44, 3, 40, 37, 12, kind, 0.4);
      storey(p, 14, 12, 34, 29, 43, 13, "plaster", "ww", "g", R.lacquer);
      p.hipped(9, 39, 7, 35, 54, 14, kind);
      for (const x of [6, 18, 30, 42]) lamp(p, x, 46, 8, true);
    } else if (plan === 2) {
      storey(p, 4, 4, 44, 36, 2, 20, w, "ohoo", "gb", R.bark, v);
      roof(p, "fine", 4, 4, 44, 36, 22, 24, kind, w, 5);
      p.box(6, 41, 2, 20, 46, 7, R.lacquer, 2);
      p.box(26, 41, 2, 40, 46, 7, R.lacquer, 2);
    } else if (plan === 3) {
      storey(p, 4, 4, 44, 38, 2, 18, w, "kohk", "wb", R.bark, v);
      storey(p, 4, 4, 44, 32, 20, 17, "ochre", "ssss", "wk");
      p.box(2, 32, 19, 46, 43, 21, R.wood, 2);
      p.box(2, 41, 21, 46, 43, 28, R.lacquer, 2, (f, a, z) => (f === "top" || z > 26 || a % 5 < 2 ? 0 : PAPER_LIT[0]));
      p.post(4, 42, 0, 19);
      p.post(43, 42, 0, 19);
      roof(p, "along", 4, 4, 44, 36, 37, 18, kind, "ochre", 5);
    } else if (plan === 4) {
      // Shop with the owner's store house of white plaster behind.
      storey(p, 24, 3, 44, 24, 2, 32, "tiles", "w", "w");
      roof(p, "along", 24, 3, 44, 24, 34, 13, "ink", "plaster", 3);
      storey(p, 4, 14, 30, 40, 2, 20, w, "oh", "k", R.bark, v);
      roof(p, "across", 4, 14, 30, 40, 22, 16, kind, w, 4);
      barrel(p, 37, 32, 2);
      barrel(p, 42, 36, 2);
      barrel(p, 36, 40, 2);
    } else {
      storey(p, 4, 4, 44, 38, 2, 21, w, "khhk", "wsb");
      roof(p, "hip", 4, 4, 44, 38, 23, 22, kind, w, 6);
      p.box(18, 14, 40, 30, 24, 46, R.wood, 1);
      p.gable(14, 34, 11, 28, 45, 7, kind);
    }
    if (plan !== 1 && plan !== 3) noren(p, plan === 4 ? 42 : 41, plan === 4 ? 17 : 14, plan === 4 ? 30 : 34, 13, 21, c);
    SIGNS[(v >> 1) % 4](p, plan === 4 ? 1 : 42, 42, 11, c);
  });
}

/** Grand stores and playhouses of four by four tiles. */
export function storeOf(v: number, mirror: boolean): Sprite {
  const kind = ROOFS[(v * 5 + Math.floor(v / 4)) % 6];
  const w = WALLS[(v * 3 + 3) % 7];
  const c = CLOTHS[(v * 5) % 7];
  const plan = v % 4;
  return draw("building.store", [4, 4], 112, mirror, [[30, 58, 14, 40], [54, 60, 14, 20]], (p) => {
    p.box(2, 2, 0, 62, 62, 3, R.stone, 3);
    if (plan === 0) {
      storey(p, 4, 4, 60, 54, 3, 21, w, "kohhok", "bwbw", R.bark, v);
      p.hipped(-1, 65, -1, 62, 22, 16, kind, 0.4);
      storey(p, 9, 9, 55, 46, 29, 18, "plaster", "mkwwkm", "wkw");
      roof(p, "fine", 9, 9, 55, 46, 47, 25, kind, "plaster", 5);
    } else if (plan === 1) {
      storey(p, 4, 4, 60, 54, 3, 20, w, "ohhhho", "bwbw", R.bark, v);
      eave(p, 1, 63, 54, 63, 20, kind);
      storey(p, 4, 4, 60, 52, 23, 18, "plaster", "wkkkkw", "wkw");
      roof(p, "along", 4, 4, 60, 52, 41, 26, kind, "plaster", 5);
      for (let i = 0; i < 5; i++) p.box(8 + i * 10, 55, 26, 15 + i * 10, 56, 36, i % 2 ? R.lacquer : R.plaster, i % 2 ? 2 : 3, (f, a, z) => (f !== "top" && a % 3 === 0 && z % 3 ? R.bark[1] : 0));
    } else if (plan === 2) {
      storey(p, 4, 4, 60, 54, 3, 20, w, "shhhs", "swsw", R.lacquer);
      p.hipped(-1, 65, -1, 62, 21, 14, kind, 0.4);
      storey(p, 9, 9, 55, 46, 27, 17, "plaster", "sssss", "sss", R.lacquer);
      p.hipped(4, 60, 4, 53, 42, 14, kind, 0.4);
      storey(p, 16, 15, 48, 39, 48, 15, "plaster", "kgk", "kk", R.lacquer);
      roof(p, "fine", 16, 15, 48, 39, 63, 18, kind, "plaster", 5);
    } else {
      storey(p, 4, 4, 60, 24, 3, 34, "tiles", "wwww", "wb");
      roof(p, "along", 4, 4, 60, 24, 37, 15, "ink", "plaster", 4);
      storey(p, 4, 28, 60, 54, 3, 22, w, "kohho", "bw", R.bark, v);
      roof(p, "along", 4, 28, 60, 54, 25, 16, kind, w, 5);
    }
    noren(p, plan === 0 ? 56 : 56, 14, 50, 14, 23, c);
    for (const x of [8, 56]) lamp(p, x, 61, 8, v % 2 === 0);
  });
}

export const smoke = (p: Pen, x: number, y: number, z: number, f: number, dark = false) => {
  for (let i = 0; i < 6; i++) {
    const t = ((i + f / 4) / 6) % 1;
    const [sx, sy] = p.at(x, y, z + t * 26);
    const r = 1 + t * 2.4;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r && hash(Math.round(a), Math.round(b), i) > t * 0.75) p.c.set(Math.round(sx + a + t * 8), Math.round(sy + b), dark ? R.stone[1 + (i % 2)] : R.plaster[1 + (i % 2)]);
  }
};
export const chimney = (p: Pen, x: number, y: number, z0: number, z1: number) => p.box(x - 2, y - 2, z0, x + 3, y + 3, z1, R.earth, 2, (f, a, z) => (f === "top" ? R.bark[0] : z % 3 === 0 || (a + (Math.floor(z / 3) % 2) * 2) % 4 === 0 ? R.earth[1] : 0));

/** Small yards of craftsmen, two by one tiles. */
export function craftYard(v: number, mirror: boolean): Sprite {
  return draw("decor.rack", [2, 1], 34, mirror, [], (p) => {
    const plan = v % 6;
    if (plan === 0) {
      // Pots drying on boards.
      for (const [z, y] of [[8, 3], [4, 8]]) {
        p.box(2, y, 0, 30, y + 4, z, R.wood, 2, (f, a) => (f !== "top" && a % 9 > 1 ? R.bark[0] : 0));
        for (let x = 5; x < 30; x += 5) p.turn(x, y + 2, z, z + 5, (t) => 1.2 + Math.sin(t * 3) * 0.9, (x + v) % 2 ? R.earth : R.tile, 2.4);
      }
    } else if (plan === 1) {
      logs(p, 3, 29, 2, 7);
      logs(p, 3, 29, 7, 4);
      p.box(20, 11, 0, 28, 15, 4, R.wood, 2);
    } else if (plan === 2) {
      for (let i = 0; i < 3; i++) p.turn(6 + i * 10, 7, 0, 8, () => 4.2, R.wood, 2.2, (t, f) => (t > 0.85 ? [R.tile, R.lacquer, R.foliage][(i + v) % 3][2] : Math.abs(t - 0.4) < 0.08 ? R.bark[1] : f > 0.9 ? R.bark[1] : 0));
    } else if (plan === 3) {
      p.post(3, 3, 0, 20);
      p.post(29, 3, 0, 20);
      eave(p, 0, 32, 0, 14, 20, POOR[v % 6]);
      p.box(5, 5, 0, 26, 11, 7, R.wood, 2);
      p.box(14, 6, 7, 19, 10, 10, R.tile, 2);
      p.post(3, 13, 0, 18);
      p.post(29, 13, 0, 18);
    } else if (plan === 4) {
      // Stones of a mason.
      p.box(3, 3, 0, 12, 12, 8, R.stone, 3, masonry(6));
      p.box(14, 2, 0, 20, 8, 14, R.stone, 3);
      stoneLamp(p, 26, 8);
      for (const [x, y] of [[16, 13], [21, 12], [11, 14]]) p.box(x, y, 0, x + 3, y + 2, 2, R.stone, 3);
    } else {
      for (let i = 0; i < 4; i++) {
        p.post(5 + i * 7, 4, 0, 22, R.crop, 1);
        p.cloth(6, 2 + i * 7, 8 + i * 7, 4, 21, (u, z) => (z % 7 === 0 ? R.plaster[2] : CLOTHS[(i + v) % 7][u ? 2 : 3] ?? R.plaster[3]));
      }
      p.box(2, 4, 21, 30, 5, 22, R.wood, 2);
    }
  });
}

/** Workshops of three by two tiles: smiths, potters, dyers, carpenters. */
export function workshopOf(v: number, mirror: boolean): Sprite {
  const kind = [...POOR, ...ROOFS][(v * 7) % 12];
  const w = (["wood", "dark", "ochre", "log", "grey", "red", "tiles"] as WallKind[])[(v * 3) % 7];
  const plan = v % 5;
  return draw("building.workshop", [3, 2], 72, mirror, [[14, 28, 12, 26]], (p, f) => {
    p.box(2, 2, 0, 46, 30, 2, R.stone, 2, masonry());
    if (plan === 0) {
      // Smithy: an open front with the forge aglow.
      storey(p, 4, 4, 32, 25, 2, 18, w, "hb", "b");
      p.box(8, 25, 2, 14, 27, 7, R.stone, 2, (q) => (q === "top" ? R.lamp[f % 2 ? 1 : 0] : 0));
      roof(p, "along", 4, 4, 32, 25, 20, 13, kind, w, 3);
      chimney(p, 38, 10, 2, 32);
      smoke(p, 38, 10, 33, f, true);
      p.box(36, 20, 2, 41, 24, 7, R.bark, 2);
      p.box(35, 20, 7, 43, 23, 9, R.tile, 3);
    } else if (plan === 1) {
      // Pottery with its domed kiln.
      storey(p, 4, 4, 26, 26, 2, 17, w, "od", "w", R.bark, v);
      roof(p, "across", 4, 4, 26, 26, 19, 13, kind, w, 3);
      p.turn(37, 14, 2, 16, (t) => 8 * Math.sqrt(1 - t * t * 0.85), R.earth, 2.3, (t, q) => (t < 0.35 && Math.abs(q + 0.35) < 0.22 ? R.lamp[f % 2 ? 1 : 0] : 0));
      chimney(p, 38, 9, 14, 24);
      smoke(p, 38, 9, 25, f);
      for (const x of [30, 35, 40, 45]) p.turn(x, 27, 2, 7, (t) => 1.3 + Math.sin(t * 3), x % 2 ? R.tile : R.earth, 2.4);
    } else if (plan === 2) {
      // Dye works with cloth high on poles.
      storey(p, 4, 4, 28, 22, 2, 17, w, "wd", "w");
      roof(p, "along", 4, 4, 28, 22, 19, 12, kind, w, 3);
      for (let i = 0; i < 3; i++) {
        p.post(34 + i * 5, 5, 2, 40, R.crop, 1);
        p.cloth(6, 32 + i * 5, 37 + i * 5, 12, 39, (u, z) => (u === ((z >> 2) + f) % 5 ? CLOTHS[(i + v) % 7][3] ?? R.plaster[3] : CLOTHS[(i + v) % 7][2]));
      }
      for (const x of [8, 18, 34, 42]) p.turn(x, 26, 2, 8, () => 3.6, R.wood, 2.2, (t) => (t > 0.8 ? CLOTHS[(x + v) % 7][2] : 0));
    } else if (plan === 3) {
      // Carpenter: beams under a wide open roof.
      storey(p, 4, 4, 20, 26, 2, 19, w, "d", "b");
      for (const x of [32, 45]) p.post(x, 5, 2, 21);
      logs(p, 23, 44, 8, 6, 2);
      p.box(24, 16, 2, 42, 21, 9, R.wood, 2);
      p.box(26, 17, 9, 40, 19, 11, R.wood, 3);
      for (const x of [32, 45]) p.post(x, 26, 2, 21);
      roof(p, "along", 4, 4, 45, 27, 21, 14, kind, w, 3);
    } else {
      // Brewery: a tall wall and rows of tubs.
      storey(p, 4, 4, 44, 22, 2, 23, w, "wbhw", "w");
      roof(p, "along", 4, 4, 44, 22, 25, 14, kind, w, 4);
      for (const x of [6, 14, 34, 42]) barrel(p, x, 27, 2, 9);
      p.turn(24, 25, 17, 24, (t) => 3.6 * Math.sin(Math.PI * (0.15 + t * 0.7)), R.foliage, 2.4);
    }
  }, { frames: 4, fps: 4 });
}

/** Stores and works of three by three tiles. */
export function worksOf(v: number, mirror: boolean): Sprite {
  const kind = ([...ROOFS, "board", "bark"] as RoofKind[])[(v * 3 + 2) % 8];
  const w = (["tiles", "plaster", "wood", "ochre", "dark", "grey", "red"] as WallKind[])[(v * 2) % 7];
  const plan = v % 5;
  return draw("building.storehouse", [3, 3], 88, mirror, [[20, 44, 12, 24]], (p, f) => {
    p.box(2, 2, 0, 46, 46, 3, R.stone, 3, masonry());
    if (plan === 0) {
      for (const [y0, y1] of [[4, 21], [25, 42]] as const) {
        storey(p, 4, y0, 42, y1, 3, 25, "tiles", "whw", "w");
        roof(p, "along", 4, y0, 42, y1, 28, 12, kind, "plaster", 3);
      }
    } else if (plan === 1) {
      storey(p, 5, 5, 42, 38, 3, 20, w, "wohw", "bw", R.bark, v);
      p.hipped(1, 46, 1, 42, 21, 13, kind, 0.5);
      storey(p, 12, 11, 35, 30, 29, 14, w, "kk", "k");
      roof(p, "along", 12, 11, 35, 30, 43, 13, kind, w, 4);
      bales(p, 8, 43);
      bales(p, 34, 43);
    } else if (plan === 2) {
      storey(p, 4, 4, 32, 40, 3, 24, w, "bhb", "wbw");
      roof(p, "across", 4, 4, 32, 40, 27, 17, kind, w, 4);
      chimney(p, 40, 12, 3, 44);
      smoke(p, 40, 12, 45, f, true);
      for (const y of [24, 32, 40]) barrel(p, 40, y, 3, 10);
    } else if (plan === 3) {
      storey(p, 4, 4, 24, 42, 3, 28, "tiles", "h", "wbw");
      roof(p, "across", 4, 4, 24, 42, 31, 12, kind, "plaster", 3);
      storey(p, 28, 14, 44, 42, 3, 18, w, "h", "wb");
      roof(p, "across", 28, 14, 44, 42, 21, 10, kind, w, 3);
    } else {
      storey(p, 4, 4, 44, 34, 3, 22, w, "hkkh", "bw");
      roof(p, "fine", 4, 4, 44, 34, 25, 20, kind, w, 4);
      eave(p, 1, 47, 36, 46, 18, kind);
      for (const x of [3, 23, 44]) p.post(x, 44, 3, 18);
      logs(p, 28, 40, 38, 5, 3);
      barrel(p, 10, 40, 3);
      barrel(p, 16, 41, 3);
    }
  }, plan === 2 ? { frames: 4, fps: 4 } : {});
}

/** Great works of four by four tiles: a sake brewery, a silk mill, a paper maker, a foundry. */
export function millOf(v: number, mirror: boolean): Sprite {
  const kind = ([...ROOFS, "board", "straw"] as RoofKind[])[(v * 5 + 1 + Math.floor(v / 8)) % 8];
  const w = WALLS[(v * 4 + 2) % 7];
  const plan = v % 4;
  return draw("building.mill", [4, 4], 104, mirror, [[24, 58, 12, 34]], (p, f) => {
    p.box(2, 2, 0, 62, 62, 3, R.stone, 3, masonry());
    if (plan === 0) {
      storey(p, 4, 4, 58, 28, 3, 32, "tiles", "wwwwww", "ww");
      roof(p, "along", 4, 4, 58, 28, 35, 18, kind, "plaster", 4);
      storey(p, 4, 32, 38, 56, 3, 20, w, "khok", "bw", R.bark, v);
      roof(p, "along", 4, 32, 38, 56, 23, 15, kind, w, 4);
      for (const [x, y] of [[46, 36], [55, 36], [46, 46], [55, 46], [50, 55]]) p.turn(x, y, 3, 16, () => 4.4, R.wood, 2.4, (t) => (Math.abs(t - 0.2) < 0.05 || Math.abs(t - 0.75) < 0.05 ? R.bark[1] : 0));
    } else if (plan === 1) {
      storey(p, 4, 5, 60, 50, 3, 20, w, "kkhhkk", "wkw");
      p.hipped(-1, 65, 0, 57, 21, 16, kind, 0.45);
      storey(p, 12, 13, 52, 38, 30, 15, w, "wwww", "ww");
      roof(p, "along", 12, 13, 52, 38, 45, 16, kind, w, 5);
      for (let i = 0; i < 4; i++) p.cloth(60, 6 + i * 14, 14 + i * 14, 4, 16, (u) => CLOTHS[(i + v) % 7][u ? 2 : 1]);
    } else if (plan === 2) {
      storey(p, 4, 4, 40, 54, 3, 24, w, "whhw", "wbwb");
      roof(p, "across", 4, 4, 40, 54, 27, 20, kind, w, 4);
      chimney(p, 50, 12, 3, 58);
      smoke(p, 50, 12, 59, f, true);
      p.turn(51, 30, 3, 20, (t) => 8 * Math.sqrt(1 - t * t * 0.85), R.earth, 2.3, (t, q) => (t < 0.3 && Math.abs(q + 0.3) < 0.2 ? R.lamp[f % 2 ? 1 : 0] : 0));
      logs(p, 46, 60, 48, 6, 3);
    } else {
      for (let i = 0; i < 3; i++) {
        storey(p, 4 + i * 19, 4, 20 + i * 19, 52, 3, 24, i % 2 ? "ochre" : "tiles", "h", "wbwb");
        roof(p, "across", 4 + i * 19, 4, 20 + i * 19, 52, 27, 12, kind, "plaster", 2);
      }
      bales(p, 10, 58);
      bales(p, 30, 58);
      barrel(p, 50, 58, 3);
    }
  }, plan === 2 ? { frames: 4, fps: 4 } : {});
}

/** Blocks of town houses around a shared court, five by four tiles. Many families live here. */
export function compound(v: number, mirror: boolean): Sprite {
  const kind = ROOFS[(v * 5 + Math.floor(v / 4)) % 6];
  const other = ROOFS[(v * 5 + Math.floor(v / 4) + 2 + (v % 3)) % 6];
  const w = WALLS[(v * 3) % 7];
  const up = (["plaster", "ochre", "red", "grey", "dark"] as WallKind[])[(v * 2) % 5];
  const plan = v % 5;
  return draw("building.compound", [5, 4], 112, mirror, [[24, 62, 14, 30], [60, 62, 14, 30]], (p) => {
    p.box(2, 2, 0, 78, 62, 3, R.stone, 3);
    if (plan === 0) {
      // A long house behind, two gabled ones at the street.
      storey(p, 5, 4, 75, 22, 3, 36, up, "wwwwwwww", "w");
      roof(p, "along", 5, 4, 75, 22, 39, 14, kind, up, 4);
      for (const [x0, x1, k, q] of [[5, 37, other, w], [43, 75, kind, "plaster"]] as [number, number, RoofKind, WallKind][]) {
        storey(p, x0, 30, x1, 56, 3, 18, q, "kdk", "bw");
        storey(p, x0, 30, x1, 54, 21, 15, up, "wgw", "wk");
        roof(p, "across", x0, 30, x1, 54, 36, 16, k, up, 3);
      }
      tree(p, 40, 58, v >> 2, 3);
    } else if (plan === 1) {
      // Four floors that step back.
      storey(p, 4, 4, 76, 58, 3, 18, w, "kdkkdk", "wbwb");
      p.hipped(-1, 81, -1, 63, 19, 14, kind, 0.4);
      storey(p, 10, 10, 70, 50, 25, 16, up, "wswsw", "wsw");
      p.hipped(4, 76, 4, 56, 39, 13, kind, 0.4);
      storey(p, 18, 16, 62, 43, 45, 15, up, "kwk", "kk");
      roof(p, "fine", 18, 16, 62, 43, 60, 20, kind, up, 5);
    } else if (plan === 2) {
      // Three different fronts wall to wall.
      const fronts: [number, number, number, RoofKind, WallKind, string][] = [[4, 27, 32, kind, up, "wgw"], [28, 52, 40, other, "plaster", "sss"], [53, 76, 28, ROOFS[(v + 3) % 6], w, "mwm"]];
      for (const [x0, x1, h, k, q, f] of fronts) {
        storey(p, x0, 6, x1, 54, 3, 18, "wood", "kdk", "wbwb");
        storey(p, x0, 6, x1, 52, 21, h - 18, q, f, "wbw");
        roof(p, "across", x0, 6, x1, 52, 3 + h, 13, k, q, 1);
        eave(p, x0, x1, 54, 61, 18, k);
      }
    } else if (plan === 3) {
      // Wings around a garden that is open to the street.
      storey(p, 4, 4, 76, 24, 3, 19, w, "bwwwwb", "w");
      storey(p, 4, 6, 76, 23, 22, 16, up, "ssssssss", "g");
      roof(p, "along", 4, 6, 76, 23, 38, 15, kind, up, 5);
      tree(p, 40, 36, 2, 3);
      storey(p, 4, 24, 24, 57, 3, 20, w, "dk", "wss");
      roof(p, "across", 4, 24, 24, 57, 23, 13, kind, w, 4);
      stoneLamp(p, 34, 50);
      tree(p, 48, 48, 0, 3);
      storey(p, 56, 24, 76, 57, 3, 20, w, "kd", "wsw");
      roof(p, "across", 56, 24, 76, 57, 23, 13, kind, w, 4);
    } else {
      storey(p, 4, 4, 76, 56, 3, 20, w, "kdkkkkdk", "bwbw");
      eave(p, 1, 79, 56, 63, 19, other);
      storey(p, 4, 6, 76, 54, 23, 17, up, "wwkkkkww", "wbw");
      p.box(2, 54, 22, 78, 58, 24, R.wood, 2);
      p.box(2, 57, 24, 78, 58, 30, R.lacquer, 2, (f, a, z) => (f === "top" || z > 28 || a % 5 < 2 ? 0 : R.bark[0]));
      roof(p, "along", 4, 6, 76, 54, 40, 24, kind, up, 5);
      for (const x of [16, 40, 64]) {
        p.box(x - 6, 36, 48, x + 6, 48, 58, R.plaster, 3, (f, a) => (f !== "top" && a % 3 === 0 ? R.bark[1] : 0));
        p.gableY(x - 9, x + 9, 32, 52, 57, 7, kind);
      }
    }
    for (const x of [6, 74]) lamp(p, x, 61, 9, v % 2 === 1);
  });
}
