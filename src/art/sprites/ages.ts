import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { FIRE, MARK, PAPER_LIT, R } from "../palette";
import type { Face, Pen, RoofKind } from "../piece";
import { future, PEAKS } from "./skyline";
import { chimney, draw, fence, pot, roof, shrub, smoke, step, tree, type Ramp } from "./homes";

/**
 * Buildings of the ages after Edo: brick and gaslight, concrete and neon, glass, and what may come one day.
 * Like the houses of Edo they are put together from parts, and a design is named by its number and never changes.
 */

/** 1 Meiji, 2 Showa, 3 Heisei, 4 Reiwa, 5 the future. */
export type Age = 1 | 2 | 3 | 4 | 5;
type Role = "home" | "shop" | "work";
export type Skin = "brick" | "cream" | "boards" | "mortar" | "tiled" | "tin" | "glass" | "panel" | "dark" | "shell" | "green" | "curtain" | "grid" | "ribs" | "band" | "neo";

const SKINS: Record<Age, Skin[]> = { 1: ["brick", "cream", "boards", "brick"], 2: ["mortar", "tiled", "cream", "mortar"], 3: ["glass", "panel", "dark", "tiled"], 4: ["curtain", "grid", "band", "ribs"], 5: ["shell", "neo", "shell", "green"] };
const [PINK, , , MINT] = MARK;
const NEON = [PINK, FIRE[1], MINT, FIRE[0], FIRE[2]];

export interface Look {
  skin: Skin;
  /** Height of a floor. */
  floor: number;
  v: number;
  /** The ground floor is a shop with wide windows. */
  shop?: boolean;
  door?: boolean;
  /** Balconies on the front. */
  rails?: boolean;
}

/** A plain wall of each kind. */
function skinOf(kind: Skin, f: Face, u: number, z: number): number {
  switch (kind) {
    case "brick":
      return z % 3 === 0 || (u + (Math.floor(z / 3) % 2) * 2) % 5 === 0 ? step(R.earth, 1, f) : step(R.earth, hash(u >> 2, z, 7) > 0.85 ? 3 : 2, f);
    case "cream":
      return step(R.plaster, 3, f);
    case "boards":
      return z % 3 === 0 ? step(R.water, 3, f) : step(R.water, 4, f);
    case "mortar":
      return step(R.stone, hash(u >> 2, z >> 2, 3) > 0.92 ? 3 : 4, f);
    case "tiled":
      return z % 3 === 0 || u % 4 === 0 ? step(R.sand, 2, f) : step(R.sand, 3, f);
    case "tin":
      return u % 3 === 0 ? step(R.tile, 2, f) : step(R.tile, 3, f);
    case "glass":
      return step(R.tile, 2, f);
    case "panel":
      return u % 12 === 0 ? step(R.plaster, 2, f) : step(R.plaster, 3, f);
    case "dark":
      return u % 6 === 0 ? step(R.tile, 0, f) : step(R.tile, 1, f);
    case "curtain":
      return step(R.water, 2, f);
    case "grid":
      return step(R.plaster, 3, f);
    case "ribs":
      return step(R.sand, u % 4 === 0 ? 2 : 1, f);
    case "band":
      return step(R.plaster, 3, f);
    case "neo":
      return step(R.tile, 1, f);
    case "shell":
      return step(R.plaster, 3, f);
    default:
      return hash(u >> 1, z >> 1, 11) > 0.6 ? step(R.foliage, 4, f) : step(R.foliage, 3, f);
  }
}

/** Floors one above the other, with windows in a grid. */
export function block(p: Pen, x0: number, y0: number, x1: number, y1: number, z0: number, floors: number, k: Look): number {
  // Walls are only drawn on whole pixels.
  [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.round);
  const h = floors * k.floor + 2;
  const trim: Ramp = k.skin === "brick" || k.skin === "boards" ? R.plaster : k.skin === "dark" || k.skin === "neo" || k.skin === "curtain" ? R.tile : k.skin === "ribs" ? R.sand : k.skin === "glass" ? R.tile : R.stone;
  p.box(x0, y0, z0, x1, y1, z0 + h, R.stone, 3, (f, a, zz) => {
    if (f === "top") return 0;
    const isFront = (f === "left") !== p.mirror;
    const long = isFront ? x1 - x0 : y1 - y0;
    const u = a - (isFront ? x0 : y0);
    const z = zz - z0;
    const n = Math.floor(z / k.floor);
    const q = z - n * k.floor;
    if (z >= h - 2) return step(trim, 3, f);
    const bays = Math.max(1, Math.round(long / (k.skin === "glass" ? 6 : 8)));
    const w = long / bays;
    const b = Math.min(bays - 1, Math.floor(u / w));
    const s = Math.floor(u - b * w);
    const lit = hash(b * 3 + (isFront ? 0 : 50), n, k.v + 5);
    const pane = lit > 0.45 ? PAPER_LIT[lit > 0.75 ? 2 : 1] : step(R.water, s % 3 === 0 ? 4 : 3, f);
    const wall = skinOf(k.skin, f, u, z);
    if (n === 0 && isFront && k.shop) {
      if (q > k.floor - 3) return step(trim, 2, f);
      if (q < 2 || s === 0) return step(R.tile, 1, f);
      return b === bays >> 1 ? (s % 4 === 0 ? R.tile[1] : R.tile[3]) : q < k.floor * 0.45 && hash(u >> 1, q >> 1, k.v) > 0.45 ? [R.lacquer, R.lamp, R.foliage, R.sakura, R.water][Math.floor(hash(u >> 2, b, k.v) * 5)][2] : PAPER_LIT[2];
    }
    if (n === 0 && isFront && k.door && b === bays >> 1 && q < k.floor - 2 && s > 0) return s === 1 || q === k.floor - 3 ? step(trim, 3, f) : s % 5 === 3 ? R.bark[1] : step(R.bark, 2, f);
    if (k.skin === "glass") {
      if (q === 0) return step(R.tile, 4, f);
      if (s === 0) return step(R.tile, 1, f);
      // The sky lies in the panes, brighter towards the top.
      return lit > 0.72 ? PAPER_LIT[1] : (u + z) % 23 < 4 ? step(R.water, 5, f) : step(R.water, z > h * 0.6 ? 4 : 3, f);
    }
    if (k.skin === "shell") {
      if (q === 0) return MINT;
      if (q < 3 || u < 2 || u > long - 3) return wall;
      return (u + n * 5) % 17 === 0 ? wall : lit > 0.6 ? PAPER_LIT[1] : step(R.water, (u + z) % 19 < 4 ? 4 : 2, f);
    }
    // Tall houses of steel: a net of panes, a grid of concrete, ribs from top to bottom, or bands of glass.
    if (k.skin === "curtain") {
      if (q === 0) return step(R.tile, n % 5 === 0 ? 4 : 2, f);
      if (s === 0) return step(R.water, 4, f);
      return lit > 0.93 ? PAPER_LIT[1] : (u * 2 + z) % 47 < 9 ? step(R.water, 5, f) : step(R.water, z > h * 0.55 ? 3 : 2, f);
    }
    if (k.skin === "grid") return q < 3 || s < 2 || u > long - 3 ? wall : lit > 0.7 ? PAPER_LIT[1] : step(R.tile, q === k.floor - 1 ? 0 : 1, f);
    if (k.skin === "ribs") return u % 4 < 2 || n % 8 === 7 ? wall : q < 2 ? step(R.bark, 1, f) : hash(u >> 2, n, k.v) > 0.8 ? PAPER_LIT[1] : step(R.bark, 0, f);
    if (k.skin === "band") return q < k.floor * 0.45 || u < 2 || u > long - 3 ? wall : u % 9 === 0 ? step(R.stone, 2, f) : lit > 0.74 ? PAPER_LIT[1] : step(R.water, (u + z) % 21 < 5 ? 4 : 2, f);
    if (k.skin === "neo") {
      if (n % 4 === 3 && q === 0) return MINT;
      if ((u + 2) % 16 === 0) return z > h * 0.12 ? PINK : wall;
      return q === 0 ? step(R.tile, 0, f) : lit > 0.72 ? PAPER_LIT[1] : (u + z) % 29 < 5 ? step(R.water, 4, f) : step(R.water, 1, f);
    }
    const open = s > w * 0.22 && s < w * 0.86;
    if (k.rails && isFront && n > 0) {
      if (q < 4) return q === 3 ? step(R.plaster, 3, f) : u % 2 ? step(R.stone, 3, f) : step(R.stone, 1, f);
      if (q > k.floor - 3) return step(R.stone, 3, f);
      return open ? pane : step(R.stone, 2, f);
    }
    if (!open || q < k.floor * 0.3 || q > k.floor * 0.82) {
      const sill = open && (q === Math.floor(k.floor * 0.3) - 1 || q === Math.ceil(k.floor * 0.82));
      return sill ? step(trim, 3, f) : k.skin === "brick" && q === 0 && n > 0 ? step(R.plaster, 2, f) : wall;
    }
    // Windows of brick houses are round at the top.
    if (k.skin === "brick" && q > k.floor * 0.72 && (s < w * 0.36 || s > w * 0.7)) return wall;
    return s === Math.floor(w * 0.54) ? step(trim, 2, f) : pane;
  });
  return z0 + h;
}

/** Letters that nobody can read, on a board that shines at night. */
function sign(p: Pen, x: number, y: number, z0: number, z1: number, v: number): void {
  const c = NEON[v % 5];
  p.box(x, y, z0, x + 5, y + 2, z1, R.tile, 1, (f, a, z) => (f === "top" ? 0 : z === z0 || z === z1 - 1 ? c : f === (p.mirror ? "right" : "left") ? (a === x || a === x + 4 ? c : (z - z0) % 5 > 1 && hash(a, z, v) > 0.35 ? PAPER_LIT[2] : R.tile[0]) : R.tile[1]));
}
export function board(p: Pen, x0: number, x1: number, y: number, z0: number, z1: number, v: number): void {
  const c = [R.lacquer[2], R.foliage[3], R.tile[2], R.lamp[0], R.sakura[2]][v % 5];
  p.box(x0, y, z0, x1, y + 2, z1, R.stone, 2, (f, a, z) => (f === "top" ? 0 : z === z0 || z === z1 - 1 ? c : f === (p.mirror ? "right" : "left") && (a - x0) % 5 < 3 && a > x0 + 1 && a < x1 - 2 && hash(a, z, v) > 0.3 ? PAPER_LIT[2] : c));
}
export const awning = (p: Pen, x0: number, x1: number, y: number, z: number, ramp: Ramp) => {
  p.field(x0, x1, y, y + 6, (_x, q) => z + (y + 6 - q) * 0.6, 1, (x, _y, down) => (down ? ramp[0] : (x >> 2) % 2 ? R.plaster[3] : ramp[2]));
  p.cast(x0, y, z, x1, y + 6, z + 2);
};
const tank = (p: Pen, x: number, y: number, z: number) => {
  for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) p.post(x + a, y + b, z, z + 4, R.stone, 1);
  p.turn(x, y, z + 4, z + 13, (t) => (t > 0.85 ? 4.4 - (t - 0.85) * 14 : 4.4), R.stone, 3.4);
};
export const mast = (p: Pen, x: number, y: number, z: number, h: number) => {
  p.post(x, y, z, z + h, R.tile, 3);
  p.dot(x, y, z + h, FIRE[0]);
  for (let i = 1; i < 4; i++) p.line([x - 4 + i, y, z + h - i * 3], [x + 4 - i, y, z + h - i * 3], R.tile[3]);
};
const cooler = (p: Pen, x: number, y: number, z: number) => p.box(Math.round(x), Math.round(y), z, Math.round(x) + 6, Math.round(y) + 5, z + 5, R.plaster, 2, (f, a, q) => (f !== "top" && (a + q) % 2 && q > z && q < z + 4 ? R.stone[1] : 0));
/** Panels that drink the sun, tilted to the front. */
export const solar = (p: Pen, x0: number, x1: number, y0: number, y1: number, z: number) => {
  p.field(x0, x1, y0, y1, (_x, y) => z + (y1 - y) * 0.45, 1, (x, y, down) => (down ? R.stone[2] : (x - x0) % 6 === 0 || (y - y0) % 5 === 0 ? R.tile[3] : (x + y) % 11 < 2 ? R.water[4] : R.tile[1]));
  p.cast(x0, y0, z, x1, y1, z + 4);
};
export const garden = (p: Pen, x0: number, y0: number, x1: number, y1: number, z: number, v: number) => {
  p.box(Math.round(x0), Math.round(y0), z, Math.round(x1), Math.round(y1), z + 2, R.foliage, 3);
  for (let i = 0; i < 4; i++) {
    const x = x0 + 4 + hash(i, v, 1) * (x1 - x0 - 8);
    const y = y0 + 4 + (i / 4) * (y1 - y0 - 6);
    shrub(p, x, y, 3 + hash(i, v, 2) * 2, i % 3 === v % 3 ? R.sakura : R.foliage, z + 2);
  }
};
/** A lamp of its time: gas, electric, or a floating light. */
export const streetLamp = (p: Pen, x: number, y: number, age: Age) => {
  p.post(x, y, 0, age === 1 ? 17 : 21, age === 1 ? R.bark : R.tile, age === 1 ? 0 : 2);
  if (age === 1) p.turn(x, y, 17, 23, (t) => (t < 0.8 ? 1.4 + t * 1.6 : 2.4 - (t - 0.8) * 8), PAPER_LIT, 1.3, (t) => (t > 0.8 || t < 0.1 ? R.bark[0] : 0));
  else p.box(x - 1, y - 1, 21, x + 4, y + 2, 23, PAPER_LIT, 1, (f) => (f === "top" ? R.tile[2] : age === 5 ? MINT : 0));
};
/** Vending machines stand at every corner. */
export const vending = (p: Pen, x: number, y: number, v: number) => {
  const r = [R.lacquer, R.tile, R.plaster][v % 3];
  p.box(x, y, 0, x + 6, y + 5, 13, r, 2, (f, a, z) => (f === (p.mirror ? "right" : "left") && z > 5 && z < 12 && a > x && a < x + 5 ? (z % 3 === 0 ? R.stone[1] : a % 2 ? PAPER_LIT[2] : FIRE[(a + z) % 3]) : 0));
};
/** Car, seen along the front. */
export const car = (p: Pen, x: number, y: number, v: number, age: Age) => {
  const r = [R.lacquer, R.plaster, R.tile, R.water, R.lamp, R.foliage][v % 6];
  const s = r.length > 3 ? 2 : 1;
  if (age < 5) for (const [a, b] of [[3, 0], [13, 0], [3, 7], [13, 7]]) p.box(x + a - 1, y + b, 0, x + a + 2, y + b + 1, 3, R.bark, 0);
  const lift = age === 5 ? 3 : 1;
  [x, y] = [Math.round(x), Math.round(y)];
  p.box(x, y, lift, x + 17, y + 8, lift + 4, r, s, (f, a, z) => (f === "top" ? 0 : a === x || a === y ? 0 : f !== (p.mirror ? "right" : "left") && z === lift + 2 && (a === y + 1 || a === y + 6) ? FIRE[2] : age === 5 && z === lift ? MINT : 0));
  p.box(x + 4, y + 1, lift + 4, x + 13, y + 7, lift + 8, r, s, (f, a, z) => (f === "top" ? 0 : z < lift + 7 ? (a % 5 === 0 ? 0 : R.water[4]) : 0));
};
export const slab = (p: Pen, w: number, d: number, age: Age, green: boolean) => {
  p.box(1, 1, 0, w - 1, d - 1, 2, R.stone, age === 1 ? 2 : 3, (f, a, z) => (f === "top" ? (green ? R.grass[hash(a >> 1, z >> 1, 4) > 0.75 ? 4 : 3] : (a % 8 === 0 || z % 8 === 0) ? R.stone[2] : 0) : 0));
};

/** A place for a helicopter to land. */
export const helipad = (p: Pen, x: number, y: number, z: number) => p.turn(x, y, z, z + 3, () => 12, R.tile, 2, (t, q) => (t < 0.8 ? 0 : Math.abs(q) > 0.86 ? R.lamp[2] : 0));

/** What covers a block: a sloping roof in the older ages, and things on a flat one later. */
export function top(p: Pen, x0: number, y0: number, x1: number, y1: number, z: number, age: Age, v: number, role: Role): void {
  [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.round);
  const [w, d] = [x1 - x0, y1 - y0];
  if (age === 1) {
    const kind = (["slate", "copper", "ink", "clay"] as RoofKind[])[v % 4];
    roof(p, v % 3 === 0 ? "hip" : v % 3 === 1 ? "along" : "fine", x0, y0, x1, y1, z, Math.min(18, 7 + d * 0.2), kind, v % 2 ? "red" : "plaster", 2);
    if (role !== "shop") chimney(p, x0 + w * 0.75, y0 + d * 0.4, z + 2, z + Math.min(20, 12 + d * 0.2));
    return;
  }
  // The rim of a flat roof.
  p.box(x0, y0, z, x1, y1, z + 3, R.stone, age === 2 ? 3 : 4, (f, a, b) => (f === "top" ? (a < x0 + 2 || a > x1 - 3 || b < y0 + 2 || b > y1 - 3 ? 0 : R.stone[(a + b) % 13 ? 2 : 1]) : age === 5 && b === z + 1 ? MINT : 0));
  const q = z + 2;
  if (w < 22 || d < 22) {
    if (age === 5) solar(p, x0 + 3, x1 - 3, y0 + 3, y1 - 3, q);
    else if (age > 2) cooler(p, x0 + 5, y0 + 5, q);
    else mast(p, x0 + 7, y0 + 7, q, 10);
    return;
  }
  if (age === 2) {
    tank(p, x0 + 9, y0 + 9, q);
    cooler(p, x1 - 12, y0 + 6, q);
    if (v % 2) mast(p, x0 + w * 0.6, y0 + d * 0.5, q, 12);
    else for (let i = 0; i < 3; i++) p.cloth(y1 - 8, x0 + 5 + i * 8, x0 + 11 + i * 8, q + 2, q + 9, (u) => [R.plaster, R.sakura, R.water][i][u ? 3 : 2]);
  } else if (age === 3 || age === 4) {
    if (age === 4 && v % 4 === 1 && w > 30 && d > 30) return helipad(p, x0 + w / 2, y0 + d / 2, q);
    if (v % 3 === 0) garden(p, x0 + 4, y0 + 4, x1 - 4, y1 - 4, q, v);
    else {
      p.box(Math.round(x0 + w * 0.25), y0 + 5, q, Math.round(x0 + w * 0.7), Math.round(y0 + d * 0.6), q + 8, R.plaster, 2, (f, _a, b) => (f !== "top" && b % 2 ? R.stone[2] : 0));
      if (v % 3 === 1) mast(p, x0 + w * 0.45, y0 + d * 0.35, q + 8, 16);
      else solar(p, x0 + 5, x1 - 5, y0 + d * 0.62, y1 - 4, q);
    }
  } else if (v % 3 === 0) {
    garden(p, x0 + 4, y0 + 4, x1 - 4, y1 - 4, q, v);
    p.turn(x0 + w / 2, y0 + d / 2, q, q + 16, (t) => Math.max(0.4, 6 * Math.sqrt(1 - t * t)), R.water, 4.4, (t, f) => (Math.abs((f * 3) % 1) < 0.12 || Math.abs(t - 0.5) < 0.05 ? R.plaster[3] : 0));
  } else if (v % 3 === 1) {
    solar(p, x0 + 4, x1 - 4, y0 + 4, y0 + d * 0.45, q);
    solar(p, x0 + 4, x1 - 4, y0 + d * 0.52, y1 - 4, q);
  } else {
    // A ring of light around a needle.
    p.turn(x0 + w / 2, y0 + d / 2, q, q + 26, (t) => (t < 0.2 ? 5 - t * 12 : 1.4), R.plaster, 3);
    p.turn(x0 + w / 2, y0 + d / 2, q + 12, q + 15, () => 9, [MINT, MINT, MINT], 1);
  }
}

/** A building of one of the later ages on a plot of `w` by `d` tiles. */
export function later(age: Age, role: Role, tier: number, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const skin = role === "work" && age === 2 ? (v % 2 ? "tin" : "mortar") : role === "work" && age === 1 ? "brick" : SKINS[age][v % 4];
  const area = tw * td;
  // Taller with every age, and with the level of the building.
  const most = role === "home" ? [0, [1, 2, 3, 4], [2, 2, 4, 6], [2, 3, 7, 11], [2, 4, 11, 19], [2, 5, 18, 38]][age] : role === "shop" ? [0, [1, 2, 2, 3], [1, 2, 3, 5], [1, 3, 5, 8], [1, 3, 8, 14], [1, 4, 14, 32]][age] : [0, [1, 1, 2, 2], [1, 1, 2, 3], [1, 2, 3, 4], [1, 2, 4, 6], [1, 2, 4, 7]][age];
  const floors = Math.max(1, (most as number[])[tier - 1] + (tier > 2 && age > 1 ? (v % 3) - 1 : 0));
  const floor = age === 1 ? 13 : role === "work" ? 13 : age === 2 ? 10 : 9;
  const slim = role === "home" && tier === 3 && area > 13;
  const lamps: [number, number, number, number][] = [[w * 0.3, d - 2, 10, 14 + area], ...(age > 1 && role === "shop" ? ([[w * 0.75, d - 2, floors * 6 + 8, 16]] as [number, number, number, number][]) : [])];
  const high = Math.round(floors * floor * (age === 5 && floors > 5 ? PEAKS[v % PEAKS.length] : 1)) + (age === 5 ? 190 : 78);
  const small = Math.min(tw, td) < 2;
  return draw(`ages.${age}.${role}.${tier}`, [tw, td], high, mirror, lamps, (p, f) => {
    const k: Look = { skin, floor, v, shop: role === "shop", door: true, rails: role === "home" && age === 2 && tier > 1 };
    if (small) {
      // A stall, a kiosk, or a row of machines on a narrow plot.
      if (role === "shop") {
        const z = block(p, 2, 1, w - 2, d - 6, 0, 1, { ...k, floor: 14 });
        if (age === 1) awning(p, 1, w - 1, d - 6, z - 6, CLOTH[v % 4]);
        p.box(1, 0, z, w - 1, d - 5, z + 2, age === 5 ? R.plaster : R.tile, age === 5 ? 3 : 2);
        if (age > 1) board(p, 4, w - 4, d - 6, z, z + 6, v);
        if (age > 2) vending(p, w - 8, d - 6, v);
      } else {
        p.box(1, 1, 0, w - 1, d - 1, 2, R.stone, 2);
        const z = block(p, 3, 2, w - 9, d - 4, 2, 1, { ...k, floor: 12 });
        if (age === 1) roof(p, "along", 3, 2, w - 9, d - 4, z, 6, "ink", "red", 1);
        else p.box(2, 1, z, w - 8, d - 3, z + 2, R.tile, 3);
        for (let i = 0; i < 2; i++) p.box(w - 8, 3 + i * 5, 2, w - 3, 7 + i * 5, 7 + ((v + i) % 3) * 2, [R.wood, R.lacquer, R.tile, R.water][(v + i + age) % 4], 2);
        if (age === 1) smoke(p, w - 12, 5, z + 6, f);
      }
      return;
    }
    slab(p, w, d, age, role === "home" && (slim || age === 5));
    if (role === "work") return plant(p, w, d, age, tier, floors, k, f);
    if (age === 5 && floors > 5 && !slim) {
      future(p, w, d, floors, v, role === "shop" ? "Shops" : "Homes");
      if (role === "shop") board(p, 7, w - 7, d - 6, floor + 1, floor + 8, v);
      for (const x of [5, w - 5]) streetLamp(p, x, d - 4, age);
      return;
    }
    const plan = v % 4;
    // Villas keep a garden, and large plots a court in front.
    const [x1, y1] = slim ? [w * 0.72, d * 0.68] : [w - 4, d - (area > 7 ? 10 : 6)];
    if (slim || (tier < 2 && role === "home")) {
      const n = slim ? Math.max(2, Math.min(4, floors >> 1)) : floors;
      const z = block(p, 4, 4, x1, y1, 2, n, k);
      if (slim && age > 1) {
        const y = block(p, 4, y1 - 2, x1 * 0.6, y1 + 10, 2, Math.max(1, n - 1), { ...k, skin: SKINS[age][(v + 1) % 4], door: false });
        garden(p, 5, y1, x1 * 0.6 - 1, y1 + 9, y, v);
      }
      top(p, 4, 4, x1, y1, z, age, v, role);
      if (slim) {
        tree(p, w - 9, 14, v);
        tree(p, w - 10, d * 0.55, v + 1);
        if (age > 1) car(p, w - 24, d - 15, v, age);
        fence(p, age === 1 ? "white" : age === 5 ? "hedge" : v % 2 ? "stone" : "hedge", "x", d - 5, 3, w * 0.45);
      } else pot(p, w - 5, d - 5, v);
    } else if (floors > 5 && plan !== 2) {
      // A tower on a broad foot.
      const foot = plan === 1 ? 2 : 1;
      const z = block(p, 4, 4, w - 4, d - 8, 2, foot, { ...k, shop: role === "shop" || plan === 0 });
      p.box(3, 3, z, w - 3, d - 7, z + 2, R.stone, 4);
      const [a, b, c, e] = plan === 3 ? [8, 6, w - 8, d * 0.62] : [10, 6, w - 10, d - 16];
      if (plan === 1) garden(p, 6, d - 18, w - 6, d - 9, z + 2, v);
      const mid = Math.ceil((floors - foot) * (plan === 0 ? 0.65 : 1));
      let q = block(p, a, b, c, e, z + 2, mid, { ...k, shop: false, door: false });
      if (floors - foot > mid) q = block(p, a + 5, b + 3, c - 5, e - 5, q, floors - foot - mid, { ...k, skin: SKINS[age][(v + 2) % 4], shop: false, door: false });
      const cut = floors - foot > mid ? 5 : 0;
      top(p, a + cut, b + cut * 0.6, c - cut, e - cut, q, age, v, role);
    } else {
      const z = block(p, 4, 4, x1, y1, 2, floors, k);
      top(p, 4, 4, x1, y1, z, age, v, role);
      if (age === 1 && floors > 1 && tier > 2) {
        // A gable over the entrance, held by columns.
        const m = w / 2;
        for (const x of [m - 7, m + 6]) p.turn(x, y1 + 4, 2, 15, () => 1.5, R.plaster, 3.4);
        p.box(m - 9, y1, 15, m + 9, y1 + 6, 18, R.plaster, 3);
      }
    }
    if (role === "shop") {
      const y = d - (area > 7 ? 10 : 6);
      if (age === 1) awning(p, 5, w - 5, y, 12, CLOTH[v % 4]);
      else {
        board(p, 7, w - 7, y, floor + 1, floor + 8, v);
        for (let i = 0; i < Math.min(3, floors - 1); i++) if (floors > 1) sign(p, i % 2 ? 6 : w - 11, y + 1, floor * (i + 1) + 9, floor * (i + 1) + 9 + Math.min(18, floor * 1.7), v + i);
      }
      if (age > 1 && age < 5) vending(p, 6, d - 6, v);
    }
    if (area > 7) {
      streetLamp(p, w - 5, d - 4, age);
      if (role === "home") shrub(p, 8, d - 5, 3.4);
      if (age > 1 && tier > 2 && !slim) shrub(p, w * 0.4, d - 5, 3.2, v % 2 ? R.sakura : R.foliage);
    }
  }, age === 1 && small ? { frames: 4, fps: 6 } : {});
}

const CLOTH: Ramp[] = [R.lacquer, R.foliage, R.tile, R.sakura];

/** Factories: halls with a saw-toothed roof, stacks, silos and tanks. */
function plant(p: Pen, w: number, d: number, age: Age, tier: number, floors: number, k: Look, f: number): void {
  const { v } = k;
  const deep = d - 10;
  const hall = tier > 2 ? w * 0.68 : w - 4;
  const z = block(p, 4, 4, hall, deep, 2, floors, k);
  if (age < 3) {
    const teeth = Math.max(2, Math.floor((hall - 4) / 12));
    const t = (hall - 4) / teeth;
    for (let i = 0; i < teeth; i++) {
      const x = 4 + i * t;
      p.field(Math.round(x), Math.round(x + t), 4, deep, (q) => z + ((q - x) / t) * 7, 1, (q, _y, down) => (down ? R.stone[1] : q > x + t - 2 ? R.water[4] : age === 1 ? R.tile[1 + (Math.floor(q) % 3 ? 1 : 0)] : R.stone[Math.floor(q) % 3 ? 3 : 2]));
    }
  } else top(p, 4, 4, hall, deep, z, age, v, "work");
  if (tier > 2) {
    const x = w * 0.68 + (w * 0.32 - 4) / 2;
    if (age === 1) {
      p.turn(x, 14, 2, z + 26, (t) => 5 - t * 2, R.earth, 2.6, (t) => (Math.abs(t - 0.95) < 0.03 ? R.plaster[2] : Math.floor(t * 40) % 3 === 0 ? R.earth[1] : 0));
      smoke(p, x, 14, z + 27, f, true);
    } else if (age === 2) {
      p.turn(x, 13, 2, z + 30, () => 3.2, R.plaster, 2.6, (t) => (Math.floor(t * 9) % 2 ? R.lacquer[2] : 0));
      smoke(p, x, 13, z + 31, f);
      tank(p, x, d * 0.5, 2);
    } else {
      p.turn(x, 14, 2, 26, (t) => (t > 0.85 ? 7 - (t - 0.85) * 34 : 7), age === 5 ? R.plaster : R.tile, 3.4, (t) => (age === 5 && Math.abs(t - 0.5) < 0.04 ? MINT : Math.floor(t * 12) % 4 === 0 ? R.stone[2] : 0));
      if (age === 5) p.turn(x, d * 0.55, 2, 18, (t) => 6 * Math.sqrt(Math.max(0.05, 1 - (t * 1.4 - 0.5) ** 2)), [MINT, R.water[4], R.water[5]], 2);
      else p.turn(x, d * 0.55, 2, 18, () => 5, R.plaster, 3.2);
    }
  }
  const load = [R.wood, R.lacquer, R.water, R.lamp];
  for (let i = 0; i < 3; i++) {
    const x = 6 + i * 10;
    if (x + 9 > w - 4) break;
    if (age === 1) p.box(x, d - 8, 2, x + 7, d - 2, 8, R.wood, 2, (g, a, q) => (g !== "top" && (a === x || q === 2 || q === 7) ? R.wood[1] : 0));
    else p.box(x, d - 8, 2, x + 9, d - 3, 8, load[(v + i) % 4], load[(v + i) % 4].length > 3 ? 2 : 1, (g, a) => (g !== "top" && a % 2 ? load[(v + i) % 4][load[(v + i) % 4].length > 3 ? 1 : 0] : 0));
  }
  if (tier > 1 && age > 1) car(p, w - 22, d - 10, v + 1, age);
}

const CROPS: Ramp[] = [R.crop, R.lacquer, R.lamp, R.foliage];
/** Farms: steam pumps and barns, greenhouses, and fields stacked in towers of light. */
export function laterFarm(age: Age, tier: number, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  return draw(`ages.farm.${age}.${tier}`, [tw, td], 96, mirror, [[w * 0.4, d * 0.5, 8, 16 + age * 4]], (p, f) => {
    p.field(1, w - 1, 1, d - 1, () => 2, 2, (x, y, down) => (down ? R.earth[0] : Math.floor(y) % 6 < 2 ? R.earth[1] : hash(x >> 1, y >> 1, v) > 0.7 ? CROPS[v % 4][1] : R.foliage[3]));
    const barn = tier > 1;
    if (barn) {
      const z = block(p, 4, 4, w * 0.46, d * 0.5, 2, 1, { skin: age === 1 ? "boards" : age === 2 ? "tin" : age < 5 ? "panel" : "shell", floor: 15, v, door: true });
      if (age < 3) roof(p, "along", 4, 4, w * 0.46, d * 0.5, z, 11, age === 1 ? "red" : "clay", age === 1 ? "red" : "grey", 2);
      else top(p, 4, 4, w * 0.46, d * 0.5, z, age, v, "home");
      const x = w * 0.46 + 8;
      p.turn(x, 11, 2, 32, (t) => (t > 0.8 ? 6 - (t - 0.8) * 26 : 6), age === 1 ? R.wood : R.plaster, 3, (t) => (Math.floor(t * 14) % 4 === 0 ? R.stone[2] : 0));
    }
    const y0 = barn ? d * 0.56 : 5;
    const houses = age === 1 ? 0 : tier === 3 ? 3 : 2;
    const wide = (w - 8) / Math.max(1, houses);
    for (let i = 0; i < houses; i++) {
      const [a, b] = [4 + i * wide + 1, 4 + (i + 1) * wide - 1];
      if (age === 5) {
        // Shelves of green under purple light.
        const n = barn ? 3 : 4;
        for (let q = 0; q < n; q++) {
          p.box(a, y0, 2 + q * 10, b, d - 5, 5 + q * 10, R.plaster, 3);
          p.box(a + 1, y0 + 1, 5 + q * 10, b - 1, d - 6, 9 + q * 10, CROPS[(v + q) % 4], 1, (g, u, z) => (g === "top" ? 0 : z === 8 + q * 10 ? PINK : hash(u, z, q) > 0.5 ? R.foliage[4] : R.foliage[3]));
          for (const x of [a, b - 1]) p.post(x, d - 6, 5 + q * 10, 12 + q * 10, R.plaster, 2);
        }
        solar(p, a, b, y0, d - 5, 2 + n * 10);
      } else {
        const m = (a + b) / 2;
        const r = (b - a) / 2;
        p.field(Math.round(a), Math.round(b), Math.round(y0), d - 5, (x) => 3 + Math.sqrt(Math.max(0, 1 - ((x + 0.5 - m) / r) ** 2)) * 13, 1, (x, y, down) => (down ? R.water[3] : Math.floor(y) % 8 === 0 ? R.plaster[2] : hash(x >> 1, y >> 1, v + i) > 0.6 ? R.foliage[4] : (x + y) % 9 < 2 ? R.plaster[3] : R.water[5]));
        p.cast(a, y0, 0, b, d - 5, 12);
      }
    }
    if (age === 1) {
      // A steam engine that pulls the plough.
      const x = w * 0.55;
      p.box(x, d - 16, 4, x + 13, d - 9, 10, R.bark, 1);
      p.box(x + 9, d - 17, 10, x + 14, d - 8, 16, R.lacquer, 2);
      p.post(x + 3, d - 13, 10, 18, R.bark, 1);
      for (const q of [2, 11]) p.turn(x + q, d - 7, 2, 6, () => 2.4, R.lacquer, 1);
      smoke(p, x + 3, d - 13, 19, f);
      for (let i = 0; i < 4; i++) shrub(p, 8 + i * 6, d - 8, 2.6, CROPS[(v + i) % 4] as Ramp, 2);
    } else if (barn && age < 5) car(p, w - 24, 8, v, age);
    fence(p, age < 3 ? "board" : "hedge", "x", d - 3, 2, w * 0.4);
  }, age === 1 ? { frames: 4, fps: 6 } : {});
}

export type Civic = "school" | "academy" | "clinic" | "hospital" | "watchhouse" | "magistrate" | "firetower" | "bell" | "bathhouse" | "theatre" | "station" | "windmill";

/** A cross of green light, as over every pharmacy. */
const cross = (p: Pen, x: number, y: number, z: number, r: number) => {
  for (const [a, b, c, e] of [[x - r / 3, z - r, x + r / 3, z + r], [x - r, z - r / 3, x + r, z + r / 3]]) p.box(Math.round(a), y, Math.round(b), Math.round(c) + 1, y + 2, Math.round(e) + 1, [MINT, MINT, MINT], 1);
};
const clock = (p: Pen, x: number, y: number, z: number, r: number) =>
  p.cloth(y, x - r, x + r, z - r, z + r, (u, q) => {
    const [a, b] = [u - r + 0.5, q - r + 0.5];
    const t = Math.hypot(a, b);
    return t > r ? 0 : t > r - 1.4 ? R.bark[1] : (Math.abs(a) < 0.8 && b > -0.5) || (Math.abs(b) < 0.8 && a > 0) ? R.bark[0] : PAPER_LIT[2];
  });
const flag = (p: Pen, x: number, y: number, z: number, f: number) => {
  p.post(x, y, z, z + 18, R.plaster, 2);
  p.cloth(y, x + 1, x + 11, z + 11 + (f % 2), z + 18 + (f % 2), (u, q) => ((u - 5) ** 2 + (q - 3) ** 2 < 5 ? R.lacquer[2] : R.plaster[3]));
};

/** What serves the town, in the dress of a later age. */
export function laterCivic(age: Age, kind: Civic, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const skin: Skin = ({ 1: "brick", 2: "mortar", 3: "panel", 4: "band", 5: "shell" } as const)[age];
  const floor = age === 1 ? 13 : 10;
  const moving = kind === "windmill" || kind === "bathhouse" || kind === "school" || kind === "station";
  return draw(`ages.${age}.${kind}`, [tw, td], 170, mirror, [[w * 0.4, d - 2, 12, 16 + tw * td]], (p, f) => {
    const k: Look = { skin, floor, v, door: true };
    if (kind === "windmill") {
      p.box(4, 4, 0, w - 4, d - 4, 2, R.grass, 3);
      const [x, y, h] = [w / 2, d / 2, age === 1 ? 44 : age === 2 ? 56 : 82];
      if (age < 3) for (const [a, b] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) for (let i = 0; i < 6; i++) p.line([x + a * (1 - i / 7), y + b * (1 - i / 7), 2 + (i * h) / 6], [x + a * (1 - (i + 1) / 7), y + b * (1 - (i + 1) / 7), 2 + ((i + 1) * h) / 6], age === 1 ? R.wood[1] : R.stone[3]);
      p.turn(x, y, 2, h, (t) => (age < 3 ? 0.8 : 3 - t * 1.6), R.plaster, 3);
      if (age === 5) p.turn(x, y, h - 30, h, () => 9, R.plaster, 3, (t, q) => (Math.floor(q * 5 + t * 12 + f) % 4 === 0 ? MINT : Math.floor(q * 5 + t * 12 + f) % 4 < 3 ? R.plaster[3] : R.water[4]));
      else {
        const blades = age === 1 ? 8 : 3;
        const r = age > 2 ? 30 : 17;
        for (let i = 0; i < blades; i++) {
          const a = ((i + f / 4) / blades) * Math.PI * 2;
          for (const o of [0, 0.7]) p.line([x, y + 4, h + o], [x + Math.cos(a) * r, y + 4, h + Math.sin(a) * r + o], age === 1 ? R.wood[3] : R.plaster[3]);
        }
        p.turn(x, y + 3, h - 2, h + 3, () => 2.4, R.lacquer, 2);
      }
      p.box(6, d - 12, 2, 16, d - 5, 11, skin === "brick" ? R.earth : R.stone, 3, (g, a, z) => (g !== "top" && a === 10 && z < 9 ? R.bark[1] : 0));
      return;
    }
    slab(p, w, d, age, kind === "school" || kind === "academy");
    if (kind === "watchhouse" || kind === "bell" || kind === "firetower") {
      const tall = kind === "firetower" ? 3 : kind === "bell" ? 4 : 1;
      if (kind === "watchhouse") {
        const z = block(p, 4, 4, w - 5, d - 8, 2, age < 3 ? 1 : 2, k);
        top(p, 4, 4, w - 5, d - 8, z, age, v + 1, "home");
        p.turn(w / 2, d - 6, 13, 18, () => 2.6, [FIRE[0], FIRE[0], FIRE[0]], 1);
        board(p, 7, w - 7, d - 8, 18, 23, 2);
      } else {
        const z = block(p, 5, 5, w - 9, d - 9, 2, tall, { ...k, skin: kind === "firetower" && age > 1 ? "mortar" : skin });
        if (kind === "bell") {
          clock(p, w / 2 - 2, d - 8, z - 7, 6);
          if (age < 3) roof(p, "hip", 5, 5, w - 9, d - 9, z, 14, "copper", "red", 1);
          else p.turn(w / 2 - 2, d / 2 - 2, z, z + 20, (t) => 7 * (1 - t) + 0.6, age === 5 ? R.plaster : R.water, 3);
        } else {
          p.box(3, 3, z, w - 7, d - 7, z + 3, R.lacquer, 2);
          for (const [a, b] of [[5, 5], [w - 10, 5], [5, d - 10], [w - 10, d - 10]]) p.post(a, b, z + 3, z + 13, R.stone, 3);
          p.box(3, 3, z + 13, w - 7, d - 7, z + 16, R.lacquer, 2);
          mast(p, w / 2 - 2, d / 2 - 2, z + 16, 14);
          // The engine waits behind its door.
          p.box(7, d - 9, 2, w - 11, d - 7, 13, R.lacquer, 2, (g, a, q) => (g !== "top" && q % 3 === 0 ? R.lacquer[1] : 0));
        }
      }
      return;
    }
    if (kind === "station") {
      const z = block(p, 4, 4, w - 4, d * 0.45, 2, age < 3 ? 1 : 2, { ...k, skin: age === 3 ? "glass" : age === 4 ? "curtain" : skin });
      if (age === 1) top(p, 4, 4, w - 4, d * 0.45, z, 1, 1, "shop");
      else p.box(2, 2, z, w - 2, d * 0.5, z + 3, age === 5 ? R.plaster : R.tile, 3);
      clock(p, w / 2, d * 0.45 + 2, z + 5, 5);
      board(p, 8, w / 2 - 8, d * 0.5, z - 6, z, 1);
      // The platform with its train.
      const x = 6 + (f % 2);
      const [r, c] = [[R.bark, 1], [R.lacquer, 2], [R.plaster, 3], [R.foliage, 3], [R.plaster, 3]][age - 1] as [Ramp, number];
      p.box(x, d - 18, age === 5 ? 6 : 4, w - 6, d - 8, 18, r, c, (g, a, q) => (g === "top" ? 0 : q > 10 && q < 15 ? (a % 7 === 0 ? 0 : PAPER_LIT[1]) : q === 8 ? (age === 1 ? FIRE[1] : age === 5 ? MINT : R.water[3]) : 0));
      for (let q = 0; q < 5; q++) p.box(9 + q * 10, d - 8, 2, 14 + q * 10, d - 7, 5, R.bark, 0);
      if (age === 1) {
        p.post(12, d - 13, 18, 25, R.bark, 0);
        smoke(p, 12, d - 13, 26, f);
      }
      p.box(2, d - 5, 2, w - 2, d - 3, 4, R.tile, 3);
      return;
    }
    if (kind === "bathhouse") {
      const z = block(p, 4, 4, w - 4, d - 8, 2, 1, { ...k, floor: 14, skin: age === 5 ? "shell" : "tiled" });
      if (age < 3) roof(p, "fine", 4, 4, w - 4, d - 8, z, 14, age === 1 ? "slate" : "tile", "plaster", 3);
      else p.turn(w / 2, d / 2 - 3, z, z + 15, (t) => 17 * Math.sqrt(Math.max(0, 1 - t * t)) + 0.4, R.water, 4.4, (t, q) => (Math.abs((q * 4) % 1) < 0.1 || Math.abs(t - 0.5) < 0.05 ? R.plaster[3] : 0));
      p.turn(w - 9, 9, z - 4, z + 34, () => 2.6, R.stone, 3.2, (t) => (t > 0.94 ? R.lacquer[2] : 0));
      smoke(p, w - 9, 9, z + 35, f);
      // The mark of hot water: three wisps over a bowl.
      p.cloth(d - 7, 14, 34, 4, 15, (u, q) => (q === 1 || (q === 2 && u > 5 && u < 14) || (q > 3 && q < 9 && [7, 10, 13].includes(u + (q > 6 ? 1 : 0))) ? R.plaster[3] : R.tile[1]));
      return;
    }
    // Larger houses: wings, a middle, and what tells them apart.
    const big = tw > 4;
    const floors = (big ? [0, 2, 3, 5, 7, 8] : [0, 2, 2, 3, 3, 4])[age];
    const z = block(p, 4, 5, w - 4, d - 14, 2, floors, { ...k, skin: kind === "theatre" ? (age === 1 ? "cream" : age === 2 ? "dark" : "glass") : skin, shop: kind === "theatre" });
    top(p, 4, 5, w - 4, d - 14, z, age, kind === "hospital" ? 1 : v + 1, "home");
    const m = w / 2;
    const mid = block(p, Math.round(m - 9), d - 16, Math.round(m + 9), d - 9, 2, floors + (kind === "hospital" || kind === "clinic" ? 0 : 1), { ...k, floor: floor });
    if (kind === "clinic" || kind === "hospital") {
      cross(p, m, d - 9, mid - 8, big ? 7 : 5);
      if (big && age > 2) p.turn(w * 0.75, d * 0.3, z + 4, z + 6, () => 11, R.tile, 2, (t, q) => (Math.abs(q) < 0.06 && t > 0.5 ? FIRE[1] : 0));
      if (big) car(p, 8, d - 11, 1, age);
    } else if (kind === "school" || kind === "academy") {
      clock(p, m, d - 8, mid - 8, 5);
      if (age < 3) roof(p, "hip", m - 9, d - 16, m + 9, d - 9, mid, 10, age === 1 ? "copper" : "slate", "red", 2);
      if (kind === "academy") p.turn(m, d - 20, mid, mid + 15, (t) => 9 * Math.sqrt(Math.max(0, 1 - t * t)) + 0.3, age === 1 ? R.water : age === 5 ? R.water : R.stone, 3.6, (_t, q) => (Math.abs((q * 3) % 1) < 0.1 ? R.plaster[2] : 0));
      flag(p, 9, d - 7, 2, f);
      tree(p, w - 9, d - 8, 2);
      shrub(p, w * 0.3, d - 6, 3.4);
    } else if (kind === "magistrate") {
      for (let i = 0; i < 6; i++) p.turn(m - 20 + i * 8, d - 7, 2, 2 + floor * 1.7, () => 1.8, R.plaster, 3.3);
      p.box(m - 23, d - 11, 2 + Math.round(floor * 1.7), m + 23, d - 4, 6 + Math.round(floor * 1.7), R.plaster, 3);
      p.turn(m, d - 14, mid, mid + 9, () => 7, R.plaster, 3);
      p.turn(m, d - 14, mid + 9, mid + 20, (t) => 8 * Math.sqrt(Math.max(0, 1 - t * t)) + 0.4, R.water, 3.6);
    } else {
      // The great picture over the entrance.
      p.box(8, d - 12, 16, w - 8, d - 9, 18 + floor * 2, R.tile, 1, (g, a, q) => {
        if (g === "top") return 0;
        if (g !== (mirror ? "right" : "left")) return R.tile[1];
        if (a < 10 || a > w - 11 || q < 18 || q > 15 + floor * 2) return (a + q) % 3 ? FIRE[1] : FIRE[2];
        const s = (a + v * 9) / 9;
        return q < 24 + Math.sin(s) * 4 ? R.water[2] : Math.hypot(a - w * 0.62, q - 28) < 6 ? FIRE[0] : age === 5 ? MINT : R.sakura[4];
      });
      sign(p, w - 12, d - 9, 20, 46, v);
      sign(p, 7, d - 9, 20, 40, v + 2);
      if (age > 1) vending(p, 8, d - 7, v);
    }
    for (const x of [6, w - 6]) streetLamp(p, x, d - 4, age);
  }, moving ? { frames: 4, fps: 6 } : {});
}
