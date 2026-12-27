import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Face, Pen } from "../piece";
import { orb, sparks } from "./glade";
import { GILT, WHITE, type Hall, type Seat } from "./heavens";
import { draw, step, type Ramp } from "./homes";
import { crystal, door, GEMS, GOLD, MANA, ROSE } from "./moon";

/**
 * The Abyssal Dome, a town on the floor of the sea. It has four districts, each with a way of building of its own:
 * reef (shells and coral), glass (white hulls, ribs and clear domes), trench (dark, lit by jellyfish) and vent (basalt, brass and hot springs).
 * Whatever is down here has to stand the weight of the water, so walls are round, ribbed and riveted.
 */
export type Deep = 1 | 2 | 3 | 4;

const { sin, cos, PI, hypot, abs, sqrt, max, min, round, floor } = Math;
export const CORAL: Ramp = [R.lacquer[0], R.lacquer[1], R.lacquer[2], R.lacquer[3], R.sand[4]];
export const PEARL: Ramp = [R.sand[1], R.sand[2], R.sand[3], R.sand[4], WHITE];
export const STEEL: Ramp = [R.stone[1], R.stone[2], R.stone[3], R.stone[4], WHITE];
export const INK: Ramp = [R.tile[0], R.tile[0], R.tile[1], R.tile[2], R.tile[3]];
export const BASALT: Ramp = [R.bark[0], R.stone[0], R.stone[1], R.stone[2], R.stone[3]];
export const GLASS: Ramp = [R.water[2], R.water[3], R.water[4], R.water[5], WHITE];
export const MAIN: Record<Deep, Ramp> = { 1: PEARL, 2: STEEL, 3: INK, 4: BASALT };
export const TRIM: Record<Deep, Ramp> = { 1: CORAL, 2: [R.water[1], R.water[2], R.water[3], R.water[4], WHITE], 3: [R.tile[2], R.tile[3], MANA, MANA, WHITE], 4: GILT };
export const SPARK: Record<Deep, number> = { 1: ROSE, 2: MANA, 3: MANA, 4: FIRE[1] };
const LIT: Record<Deep, number> = { 1: PAPER_LIT[2], 2: PAPER_LIT[2], 3: MANA, 4: FIRE[2] };
const SHADE: Record<Deep, number> = { 1: 2, 2: 2.8, 3: 2.2, 4: 2.4 };

/** Air that rises from whatever breathes down here. */
export const bubbles = (p: Pen, x: number, y: number, z: number, h: number, n: number, f: number) => {
  for (let i = 0; i < n; i++) {
    const up = (hash(i, 3, 7) * h + f * (h / 4)) % h;
    const [sx, sy] = p.at(x + sin(i * 2.3 + up * 0.3) * 2, y + cos(i * 1.7) * 2, z + up);
    p.c.set(sx, sy, WHITE);
    if (i % 2) for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) p.c.set(sx + a, sy + b, R.water[5]);
  }
};

/** Coral that branches as it grows. */
export function coral(p: Pen, x: number, y: number, z: number, h: number, ramp: Ramp, seed: number): void {
  const grow = (a: number, b: number, c: number, way: number, len: number, n: number) => {
    const [dx, dy] = [cos(way) * 0.55, sin(way) * 0.55];
    for (let i = 0; i < len; i++) {
      p.dot(a + dx * i, b + dy * i, c + i, ramp[2 + (i % 3 ? 0 : 1)]);
      p.dot(a + dx * i + 0.6, b + dy * i - 0.6, c + i, ramp[1]);
    }
    const [q, r, s] = [a + dx * len, b + dy * len, c + len];
    if (n) for (const e of [-1, 1]) grow(q, r, s, way + e * (0.8 + hash(seed, n, e + 3) * 0.7), len * 0.72, n - 1);
    else p.dot(q, r, s, WHITE);
  };
  for (let i = 0; i < 3; i++) grow(x, y, z, i * 2.1 + seed, h * 0.38, 2);
  p.cast(x - h * 0.2, y - h * 0.2, z, x + h * 0.2, y + h * 0.2, z + h * 0.8);
}
/** Kelp that sways in the current. */
export function kelp(p: Pen, x: number, y: number, z: number, h: number, f: number, seed = 0, ramp: Ramp = R.foliage): void {
  for (let i = 0; i < h; i++) {
    const s = sin(i * 0.28 + f * 1.57 + seed) * (0.6 + i * 0.05);
    p.dot(x + s, y - s, z + i, ramp[2]);
    if (i % 4 === 1) for (let k = 1; k < 4; k++) p.dot(x + s + k * 0.6, y - s - k * 0.6, z + i + k * 0.7, ramp[3]);
    if (i % 4 === 3) for (let k = 1; k < 4; k++) p.dot(x + s - k * 0.6, y - s + k * 0.6, z + i + k * 0.7, ramp[4]);
  }
}

/** The plate that a building stands on, with a collar of rivets and anchors at its corners. */
export function plate(p: Pen, k: Deep, w: number, d: number, seed: number): void {
  p.box(2, 2, 0, w - 2, d - 2, 3, k === 1 ? PEARL : k === 4 ? BASALT : k === 3 ? INK : STEEL, 1, (f, a, z) => {
    if (f !== "top") return z === 2 ? step(TRIM[k], 2, f) : a % 6 === 2 && z === 1 ? step(TRIM[k], 3, f) : 0;
    if (k === 1) return hypot((a % 12) - 6, (z % 8) - 8) % 3 < 1 ? R.sand[2] : hash(a, z, seed) > 0.96 ? ROSE : R.sand[3];
    if (k === 2) return a % 10 === 2 || z % 10 === 2 ? R.stone[3] : R.stone[4];
    if (k === 3) return (a + z) % 14 === 0 || (a - z + 200) % 14 === 0 ? R.tile[2] : hash(a, z, seed) > 0.97 ? MANA : R.tile[1];
    return hash(a >> 2, z >> 2, seed) > 0.75 ? R.stone[1] : a % 9 === 0 ? R.bark[0] : R.stone[0];
  });
  if (w + d < 48) return;
  for (const [x, y] of [[4, d - 4], [w - 4, d - 4], [w - 4, 4]]) p.turn(x, y, 3, 7, (t) => 2.4 - t, TRIM[k], 2.4);
}
const FLOOR = 3;

/** Round hull with ribs and portholes. Returns where it ends. */
export function drum(p: Pen, k: Deep, x: number, y: number, z0: number, r: number, h: number, floors = 1): number {
  const each = h / floors;
  [z0, h] = [round(z0), round(h)];
  p.turn(x, y, z0, z0 + h, (t) => r * (k === 1 ? 0.92 + sin(t * PI) * 0.1 : k === 4 ? 1.08 - t * 0.12 : 1), MAIN[k], SHADE[k], (t, f) => {
    const [z, q] = [t * h, (t * h) % each];
    if (z > h - 2 || z < 1.5) return TRIM[k][2];
    const lane = ((f + 1.1) * r) / 5;
    const s = (lane % 1) - 0.5;
    const hole = hypot(s * 5, (q - each * 0.55) * 1.05);
    if (hole < 1.9) return s < 0 && q > each * 0.58 ? WHITE : LIT[k];
    if (hole < 3) return TRIM[k][3];
    if (k === 1) return abs((q + sin(lane * 6.3) * 1.4) % 5) < 0.7 ? R.sand[1] : 0;
    if (k === 3) return abs(abs(s) - 0.5) < 0.08 ? MANA : 0;
    if (abs(abs(s) - 0.5) < 0.1) return k === 2 ? R.stone[2] : GILT[1];
    return k === 4 && floor(z) % 5 === 0 ? R.bark[0] : 0;
  });
  return z0 + h;
}

/** Paint for a straight wall: plates between ribs, with round windows. */
function hullWall(k: Deep, f: Face, u: number, wide: number, z: number, h: number, floors: number): number {
  const each = h / floors;
  const q = z % each;
  const n = max(1, floor(wide / 10));
  const pitch = wide / n;
  const s = (u % pitch) - pitch / 2 + 0.5;
  if (z >= h - 2) return step(TRIM[k], 2, f);
  const hole = hypot(s, q - each * 0.55);
  if (hole < 2.4) return s < 0 && q > each * 0.6 ? WHITE : LIT[k];
  if (hole < 3.6) return step(TRIM[k], 2, f);
  if (abs(abs(s) - pitch / 2) < 1) return step(k === 1 ? CORAL : k === 2 ? STEEL : k === 3 ? TRIM[3] : GILT, k === 3 ? 1 : 2, f);
  if (k === 1) return (floor(z) + (floor(u / 3) % 2)) % 4 === 0 ? step(PEARL, 1, f) : step(PEARL, 3, f);
  if (k === 2) return z < 2 ? step(TRIM[2], 2, f) : step(STEEL, 3, f);
  if (k === 3) return hash(floor(u), floor(z), 9) > 0.97 ? MANA : step(INK, 2, f);
  return floor(z) % 5 === 0 || (floor(u) + (floor(z / 5) % 2) * 4) % 8 === 0 ? step(BASALT, 1, f) : step(BASALT, 3, f);
}
export function hull(p: Pen, k: Deep, x0: number, y0: number, x1: number, y1: number, z0: number, h: number, floors = 1): number {
  [x0, y0, x1, y1, z0, h] = [x0, y0, x1, y1, z0, h].map(round);
  p.box(x0, y0, z0, x1, y1, z0 + h, MAIN[k], 2, (f, a, z) => {
    if (f === "top") return a % 8 === 0 ? MAIN[k][2] : MAIN[k][3];
    const front = (f === "left") !== p.mirror;
    return hullWall(k, f, a - (front ? x0 : y0), front ? x1 - x0 : y1 - y0, z - z0, h, floors);
  });
  return z0 + h;
}

/** Clear dome with ribs. Something green grows under it. */
export function dome(p: Pen, x: number, y: number, z: number, r: number, h: number, seed = 0, ramp: Ramp = GLASS): void {
  p.turn(x, y, round(z), round(z + h), (t) => r * sqrt(max(0, 1 - t * t)) + 0.4, ramp, 1.9, (t, f) => {
    if (t < 0.07) return R.stone[4];
    const lane = Math.asin(max(-1, min(1, f))) / (PI / 5);
    if (abs(lane - round(lane)) < 0.09) return WHITE;
    if (abs(t - 0.52) < 0.03) return WHITE;
    if (f < -0.35 && f > -0.62 && t > 0.3 && t < 0.75) return WHITE;
    return t < 0.42 && hash(round(f * r), round(t * h * 0.6), seed) > 0.5 ? R.foliage[3 + (round(f * r) & 1)] : 0;
  });
}

/** What closes a tower or a hall at its top: a shell, a clear dome, a jellyfish or a boiler with its chimneys. */
export function crown(p: Pen, k: Deep, x: number, y: number, z: number, r: number, h: number, seed = 0, f = 0): void {
  z = round(z);
  if (k === 1) {
    // A shell that winds to its tip.
    const c = seed % 3 === 1 ? CORAL : seed % 3 === 2 ? R.sakura : PEARL;
    p.turn(x, y, z, z + h, (t) => r * 1.25 * (1 - t) ** 0.85 * (1 + 0.16 * sin(t * 22)) + 0.5, c, 2.7, (t, q) => (((t * 5.2 + q * 0.32 + 9) % 1) < 0.17 ? c[1] : ((t * 5.2 + q * 0.32 + 9) % 1) > 0.86 ? WHITE : 0));
    p.dot(x, y, z + h + 1, GOLD);
  } else if (k === 2) {
    dome(p, x, y, z, r * 1.15, min(h, r * 1.7), seed);
    const top = z + round(min(h, r * 1.7));
    p.turn(x, y, top, top + 3, () => 1.6, STEEL, 3);
    p.line([x, y, top + 3], [x, y, top + 8], R.stone[2]);
    p.dot(x, y, top + 9, f % 2 ? ROSE : WHITE);
  } else if (k === 3) {
    // Jellyfish: a glowing bell, and threads that hang over the walls.
    const c: Ramp = seed % 2 ? [R.tile[2], R.lacquer[3], ROSE, WHITE, WHITE] : [R.tile[2], R.water[3], MANA, WHITE, WHITE];
    const b = z + [0, 1, 1, 0][f % 4];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2 + 0.3;
      if (cos(a) + sin(a) < -0.3) continue;
      for (let q = 0; q < h * 0.5; q++) if (q % 4 !== 3) p.dot(x + cos(a) * r * 1.2 + sin(q * 0.7 + f + i) * 0.7, y + sin(a) * r * 1.2, b + 2 - q, c[1 + (q % 2)]);
    }
    p.turn(x, y, b, b + round(h * 0.72), (t) => r * 1.32 * sqrt(max(0, 1 - t ** 2.4)) + 0.4, c, 1.5, (t, q) => (t < 0.1 ? WHITE : hypot(q + 0.35, (t - 0.6) * 1.5) < 0.16 ? WHITE : hash(round(q * 5), round(t * 6), seed) > 0.84 ? WHITE : 0));
  } else {
    p.turn(x, y, z, z + round(h * 0.55), (t) => r * 1.14 * sqrt(max(0, 1 - t * t * 0.86)) + 0.4, GILT, 2, (t, q) => (abs(((q + 1) * 4) % 1 - 0.5) < 0.09 ? R.wood[1] : t < 0.12 ? R.lamp[0] : 0));
    const top = z + round(h * 0.55);
    p.turn(x, y, top - 1, top + 3, () => r * 0.42, GILT, 2.4);
    for (const e of [-1, 1]) {
      p.turn(x + e * r * 0.6, y - e * r * 0.4, z + 2, z + round(h * 0.8), () => 1.9, BASALT, 2.4, (t) => (t > 0.84 ? GOLD : 0));
      bubbles(p, x + e * r * 0.6, y - e * r * 0.4, z + round(h * 0.8), h * 0.5, 4, f);
    }
  }
}
export const turret = (p: Pen, k: Deep, x: number, y: number, z: number, r: number, h: number, seed: number, f = 0) =>
  crown(p, k, x, y, drum(p, k, x, y, z, r, h, max(1, round(h / 13))), r, round(r * 2.2 + 6), seed, f);

/** A pipe big enough to walk through, along x. */
export function tunnel(p: Pen, x0: number, x1: number, y: number, z: number, r: number, k: Deep = 2): void {
  p.field(round(x0), round(x1), round(y - r), round(y + r), (_x, b) => z + sqrt(max(0, 1 - ((b + 0.5 - y) / r) ** 2)) * r * 1.5, 3, (x, b, down) => {
    const t = (b + 0.5 - y) / r;
    if ((x - round(x0)) % 9 < 2) return TRIM[k][down ? 1 : 2];
    return down ? R.water[2] : abs(t + 0.3) < 0.16 ? WHITE : t > 0.3 ? R.water[3] : R.water[4];
  });
  p.cast(x0, y - r, z, x1, y + r, z + r);
}

/** What grows between the buildings. */
export function plant(p: Pen, k: Deep, x: number, y: number, seed: number, z = FLOOR, f = 0): void {
  if (k === 1) coral(p, x, y, z, 11 + (seed % 3) * 2, [CORAL, R.sakura, GILT][seed % 3], seed);
  else if (k === 2) for (const e of [-1.4, 1.2]) kelp(p, x + e, y - e, z, 9 + (seed % 4) * 2, f, seed + e);
  else if (k === 3) {
    p.line([x, y, z], [x + 1, y - 1, z + 8 + (seed % 3)], R.tile[3]);
    orb(p, x + 1, y - 1, z + 7 + (seed % 3), 2.2, [seed % 2 ? ROSE : MANA, WHITE, WHITE], 0.6);
  } else {
    p.turn(x, y, z, z + 6, (t) => 3 - t * 1.4, BASALT, 2.4, (t) => (t > 0.8 ? FIRE[1] : 0));
    bubbles(p, x, y, z + 6, 10, 3, f);
  }
}
const lights = (w: number, d: number): [number, number, number, number][] => [[w * 0.4, d - 3, 14, 14 + w * 0.16], [w - 4, d * 0.5, 14, 12 + d * 0.14]];

const SIGN: Record<string, [string[], Record<string, number>]> = {
  book: [["wwww.wwww", "wsswwwssw", "wwwwrwwww", "wsswrwssw", "wwwwrwwww", "wsswrwssw", ".rrrrrrr."], { w: WHITE, s: R.stone[2], r: R.lacquer[2] }],
  shell: [["...www...", ".wwrwrww.", "wwrwwwrww", "wrwwrwwrw", ".wrwrwrw.", "..wrwrw..", "...wrw...", "..rrrrr.."], { w: WHITE, r: ROSE }],
  heart: [[".rr...rr.", "rwrr.rrrr", "rrrrrrrrr", ".rrrrrrr.", "..rrrrr..", "...rrr...", "....r...."], { r: ROSE, w: WHITE }],
  cross: [["...rrr...", "...rrr...", "rrrrrrrrr", "rrrwwwrrr", "rrrrrrrrr", "...rrr...", "...rrr..."], { r: R.lacquer[2], w: WHITE }],
  anchor: [["...yyy...", "...y.y...", "....y....", "..yyyyy..", "....y....", "y...y...y", "yy..y..yy", ".yyyyyyy.", "...yyy..."], { y: GOLD }],
  mask: [["wwwwwwwww", "wddwwwddw", "wwwwwwwww", "wrwwwwwrw", "wwrrrrrww", ".wwwwwww.", "..wwwww.."], { w: WHITE, d: R.bark[0], r: R.lacquer[2] }],
  cup: [["..s..s...", "...s..s..", "wwwwwww..", "wwwwwwwww", "wwwwwww.w", "wwwwwwwww", ".wwwww...", "yyyyyyyy."], { w: WHITE, s: R.water[5], y: GOLD }],
  reel: [["yyyyyyyyy", ".rrrrrrr.", ".rwrrrwr.", ".rrwrwrr.", ".rrrwrrr.", ".rwrrrwr.", "yyyyyyyyy"], { y: GOLD, r: MANA, w: WHITE }],
};
const sign = (p: Pen, name: string, x: number, y: number, z: number) => {
  const [art, ink] = SIGN[name];
  art.forEach((l, j) => [...l].forEach((c, i) => ink[c] && p.dot(x + i - 4, y, z + art.length - j, ink[c])));
};
/** Round hatch with a wheel. */
const hatch = (p: Pen, k: Deep, x: number, y: number, z: number, r = 5) => p.cloth(y, round(x - r - 1), round(x + r + 2), z, z + 2 * r + 2, (u, q) => {
  const [a, b] = [u - r - 1, q - r];
  const e = hypot(a, b);
  return e > r + 0.6 ? 0 : e > r - 1 ? TRIM[k][3] : e < 1.2 ? GOLD : abs(a) < 0.6 || abs(b) < 0.6 ? R.stone[3] : k === 3 ? R.tile[2] : R.wood[1];
});

export function hall(k: Deep, trade: Hall, tier: number, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const s = v * 5 + tier;
  return draw(`deep.${k}.${trade}${tw}${td}`, [tw, td], 170, mirror, lights(w, d), (p, f) => {
    plate(p, k, w, d, s);
    const z = FLOOR;
    const front = d - (trade === "home" ? 9 : 12);
    const r0 = min(w, d);
    if (td === 1) {
      if (v % 2) tunnel(p, 4, w - 12, 7, z, 5, k);
      else hull(p, k, 4, 3, w - 13, 10, z, 10);
      crown(p, k, w - 9, 7, drum(p, k, w - 9, 7, z, 4.6, 9), 4.4, 12, s, f);
    } else if (tier === 1) {
      // One round pod, or two that are joined by a pipe.
      const x = tw > td ? w * 0.3 : w * 0.46;
      if (tw > td || v % 3 === 2) {
        tunnel(p, x, w - 11, d * 0.38, z, 4.6, k);
        crown(p, k, w - 11, d * 0.38, drum(p, k, w - 11, d * 0.38, z, 5.4, 10), 5, 13, s + 1, f);
      }
      crown(p, k, x, d * 0.46, drum(p, k, x, d * 0.46, z, r0 * 0.31, 13), r0 * 0.28, 16 + (v % 3) * 4, s, f);
      hatch(p, k, x, round(d * 0.46 + r0 * 0.31), z, 3);
    } else if (tier === 2) {
      const top = hull(p, k, 7, 7, w - 9, front, z, 15);
      crown(p, k, w * (v % 2 ? 0.36 : 0.6), d * 0.4, top, r0 * 0.24, 21, s, f);
      turret(p, k, v % 2 ? w - 12 : 11, front - 4, z, 5.4, 20 + (v % 3) * 5, s + 1, f);
      hatch(p, k, w * 0.48, front, z, 4);
    } else if (tier === 3) {
      turret(p, k, 13, 12, z, 6.4, 40 + (v % 3) * 7, s + 1, f);
      if (v % 2) {
        const top = drum(p, k, w * 0.54, d * 0.46, z, r0 * 0.36, 26, 2);
        crown(p, k, w * 0.54, d * 0.46, top, r0 * 0.32, 26, s, f);
        hatch(p, k, w * 0.52, round(d * 0.46 + r0 * 0.36), z, 4);
      } else {
        const top = hull(p, k, 8, 9, w - 9, front, z, 24, 2);
        crown(p, k, w * 0.52, d * 0.42, drum(p, k, w * 0.52, d * 0.42, top, r0 * 0.2, 9), r0 * 0.2, 22, s, f);
        hatch(p, k, w * 0.46, front, z, 5);
      }
      if (v % 3) turret(p, k, w - 12, front - 4, z, 5, 22, s + 2, f);
    } else {
      turret(p, k, 14, 14, z, 7.4, 54, s + 1, f);
      turret(p, k, w - 16, 14, z, 7, 44 + (v % 2) * 10, s + 2, f);
      tunnel(p, 16, w - 16, 14, z + 30, 4, k);
      const top = hull(p, k, 9, 15, w - 10, front, z, 26, 2);
      const m = drum(p, k, w * 0.5, d * 0.47, top, r0 * 0.27, 13);
      crown(p, k, w * 0.5, d * 0.47, m, r0 * 0.25, 32, s, f);
      turret(p, k, 12, front - 4, z, 6, 30, s + 3, f);
      turret(p, k, w - 14, front - 4, z, 6, v % 2 ? 36 : 28, s + 4, f);
      hatch(p, k, w * 0.5, front, z, 6);
    }
    if (trade === "shop") {
      const y = td === 1 ? 10 : front;
      const [a, b] = td === 1 ? [4, w - 14] : [9, round(w * 0.42)];
      p.field(a, b, y, y + 6, (_x, q) => z + 13 - (q - y) * 0.6, 2, (x, _y, e) => (e ? TRIM[k][1] : (x >> 2) % 2 ? WHITE : [R.lacquer[2], R.water[3], R.lacquer[3], GOLD][k - 1]));
      p.box(a + 1, y + 1, z, b - 1, y + 5, z + 5, R.wood, 2, (q, u, h) => (q === "top" ? [ROSE, GOLD, MANA, WHITE, R.foliage[4]][floor(hash(u >> 1, h >> 1, s) * 5)] : 0));
      p.post(w - 7, d - 7, z, z + 16, TRIM[k], 2);
      orb(p, w - 7, d - 7, z + 16, 3, [SPARK[k], SPARK[k], WHITE], 1);
    } else if (trade === "work") {
      if (tier > 1) {
        // A pump that never rests.
        const [x, y] = [w - 11, d - 9];
        p.turn(x, y, z, z + 9, () => 4, TRIM[k], 2.2, (t) => (abs(t - 0.5) < 0.1 ? WHITE : 0));
        const up = [0, 2, 4, 2][f % 4];
        p.turn(x, y, z + 9, z + 12 + up, () => 1.4, STEEL, 3);
        p.turn(x, y, z + 12 + up, z + 14 + up, () => 3, k === 4 ? GILT : STEEL, 3);
        bubbles(p, x, y, z + 14, 18, 5, f);
      }
      for (let i = 0; i <= tier; i++) p.box(6 + i * 7, d - 9, z, 11 + i * 7, d - 5, z + 4 + (i % 2) * 2, i % 2 ? TRIM[k] : R.wood, 2, (q) => (q === "top" ? [SPARK[k], WHITE][i & 1] : 0));
    } else if (td > 1) for (let i = 0; i < tier; i++) plant(p, k, 8 + i * (w / (tier + 1)), d - 6, s + i, z, f);
  }, { frames: 4, fps: trade === "work" ? 5 : 3, room: 14 });
}

/** Farms on the sea floor: pearl oysters, kelp, glowing algae and tube worms at a warm spring. The last kind is a forest. */
export function field(k: Deep, tier: number, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const z = FLOOR;
  return draw(`deep.${k}.farm${tier}`, [tw, td], 110, mirror, lights(w, d).slice(0, tier > 1 ? 2 : k === 3 ? 1 : 0), (p, f) => {
    plate(p, k, w, d, v);
    if (tier === 4) {
      for (let y = 10; y < d - 5; y += 13) for (let x = 10; x < w - 5; x += 13) {
        const n = x * 3 + y + v;
        if (k === 1) coral(p, x, y, z, 24 + (n % 5), [CORAL, R.sakura, GILT, R.water][n % 4], n);
        else if (k === 3) crown(p, 3, x, y, z + 12, 4.4, 13, n, f), p.line([x, y, z], [x, y, z + 12], R.tile[3]);
        else if (k === 4) (p.turn(x, y, z, z + 15 + (n % 6), (t) => 3 - t, BASALT, 2.2), p.turn(x, y, z + 15 + (n % 6), z + 18 + (n % 6), () => 2.6, R.lacquer, 2.4), bubbles(p, x, y, z + 20, 12, 3, f));
        else for (const [a, b] of [[-2, 0], [2, -1], [0, 2.5]]) kelp(p, x + a, y + b, z, 24 + (n % 7), f, n + a);
      }
      return;
    }
    const y0 = tier === 1 ? 7 : round(d * 0.48);
    if (tier > 1) {
      const top = drum(p, k, w * 0.27, d * 0.24, z, d * 0.15, 14);
      crown(p, k, w * 0.27, d * 0.24, top, d * 0.14, 18, v, f);
      tunnel(p, w * 0.35, w * 0.7, d * 0.24, z, 4.4, k);
      turret(p, k, w * 0.7, d * 0.24, z, 6, tier > 2 ? 32 : 18, v + 1, f);
      if (tier > 2) turret(p, k, w * 0.87, d * 0.26, z, 5, 20, v + 2, f);
    }
    for (let y = y0; y < d - 8; y += 9) {
      p.box(7, y, z, w - 8, y + 6, z + 2, k === 3 ? INK : k === 4 ? BASALT : R.sand, k === 1 || k === 2 ? 2 : 1);
      for (let x = 11; x < w - 9; x += 7) {
        const n = x + y + v;
        if (k === 1) {
          p.turn(x, y + 3, z + 2, z + 4, (t) => 2 + t * 1.4, R.stone, 2.4);
          p.turn(x, y + 3, z + 4, z + 5, () => 2.8, R.sakura, 3);
          p.dot(x, y + 3, z + 6, WHITE), p.dot(x + 0.5, y + 2.5, z + 6, n % 3 ? WHITE : ROSE);
        } else if (k === 2) kelp(p, x, y + 3, z + 2, 9 + (n % 4), f, n);
        else if (k === 3) orb(p, x, y + 3, z + 1, 2.4 + (n % 2) * 0.6, [R.foliage[2], R.foliage[4], MANA, WHITE], 1.6);
        else {
          const h = 5 + (n % 4);
          p.turn(x, y + 3, z + 2, z + 2 + h, () => 1.1, PEARL, 2.6);
          p.turn(x, y + 3, z + 2 + h, z + 5 + h, (t) => 1.6 - t, R.lacquer, 2.6);
        }
      }
    }
  }, { room: 14, frames: 4, fps: 3 });
}

/** What serves everybody, and the wonders on the floor of the sea. */
export function seat(k: Deep, kind: Seat, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const z = FLOOR;
  const s = v * 7 + tw;
  const [m, n] = [w / 2 - 0.5, d / 2 - 0.5];
  return draw(`deep.${k}.${kind}`, [tw, td], kind === "palace" || kind === "pagoda" ? 210 : 175, mirror, kind === "gate" ? [[m, 8, 26, 24]] : lights(w, d), (p, f) => {
    const glow = [SPARK[k], SPARK[k], WHITE];
    const bob = [0, 1, 2, 1][f % 4];
    if (kind !== "gate") plate(p, k, w, d, s);
    switch (kind) {
      case "gate": {
        // Ribs of something very large, or a ring that opens.
        for (const x of [8, w - 9]) p.turn(x, 8, 0, 6, (t) => 6 - t * 2, MAIN[k], 2.4);
        p.cloth(8, 2, w - 3, 5, 48, (u, q) => {
          const r = hypot((u - (w - 5) / 2) / ((w - 9) / 2), q / 41);
          return r > 1 || r < 0.8 ? 0 : floor(Math.atan2(q, u - (w - 5) / 2) * 9) % 3 === 0 ? TRIM[k][3] : MAIN[k][r > 0.93 ? 1 : r < 0.85 ? 3 : 2];
        });
        for (const x of [8, w - 9]) crown(p, k, x, 9, 6, 3, 9, s, f);
        sign(p, "anchor", m, 9, 30);
        return;
      }
      case "pagoda": {
        // Tower of pearls: one pod on top of another.
        let [at, r] = [z, min(w, d) * 0.32];
        for (let i = 0; i < 5; i++) {
          at = drum(p, k, m, n, at, r, 14);
          p.turn(m, n, at - 1, at + 3, (t) => r * (1.45 - t * 0.45), i % 2 ? TRIM[k] : MAIN[k], 2.4);
          at += 3;
          r *= 0.85;
        }
        crown(p, k, m, n, at, r, 24, s, f);
        hatch(p, k, m, round(n + min(w, d) * 0.32), z, 4);
        return;
      }
      case "watchhouse":
        crown(p, k, m, n - 2, drum(p, k, m, n - 2, z, 7, 24, 2), 6, 16, s, f);
        hatch(p, k, m, round(n + 5), z, 3);
        // Searchlight.
        for (let i = 0; i < 12; i++) for (let e = -i / 4; e <= i / 4; e++) if ((i + round(e)) % 2) p.dot(m + 6 + i, n + 4 + e, z + 20 - i * 0.2, WHITE);
        p.turn(m + 6, n + 4, z + 17, z + 21, () => 2, STEEL, 3);
        return;
      case "firetower": {
        // Repair crew: a bell that comes down with patches for a hull.
        for (const [x, y] of [[8, 8], [w - 9, 8], [8, d - 9], [w - 9, d - 9]]) p.line([x, y, z], [m, n, z + 48], R.stone[2]), p.line([x + 0.6, y, z], [m + 0.6, n, z + 48], TRIM[k][2]);
        p.turn(m, n, z + 47, z + 50, () => 4, TRIM[k], 2.4);
        p.line([m, n, z + 47], [m, n, z + 28 + bob], WHITE);
        p.turn(m, n, z + 10 + bob, z + 28 + bob, (t) => 7 * sqrt(max(0.08, 1 - (t * 1.4 - 0.4) ** 2)), GILT, 2.2, (t, q) => (hypot(q, (t - 0.45) * 2) < 0.4 ? (hypot(q, (t - 0.45) * 2) < 0.26 ? MANA : R.wood[1]) : 0));
        bubbles(p, m, n, z + 4, 10, 4, f);
        return;
      }
      case "bell": {
        for (const [x, y] of [[8, 8], [w - 9, 8], [8, d - 9], [w - 9, d - 9]]) p.turn(x, y, z, z + 28, () => 1.9, k === 1 ? CORAL : MAIN[k], 2.8);
        p.turn(m + (f === 1 ? 1 : f === 3 ? -1 : 0), n, z + 11, z + 25, (t) => (t < 0.14 ? 6.6 : 5.8 - t * 3.2), GILT, 2.6);
        crown(p, k, m, n, z + 28, w * 0.3, 20, s, f);
        return;
      }
      case "windmill": {
        // Current mill: its screw turns with the tide.
        crown(p, k, m, n - 5, drum(p, k, m, n - 5, z, 8, 34, 2), 7, 16, s, f);
        const [cx, cy, cz] = [round(m), round(n + 6), z + 26];
        p.iso.planeY(cy, cx - 20, cx + 21, cz - 20, cz + 21, (x, q) => {
          const [a, b] = [x - cx, q - cz];
          const r = hypot(a, b);
          if (r > 20) return 0;
          if (r < 3) return GOLD;
          const t = ((((Math.atan2(b, a) - r * 0.06 - (f / 4) * ((PI * 2) / 3)) / ((PI * 2) / 3)) % 1) + 1) % 1;
          return t > 0.36 * sin((r / 21) * PI * 0.8 + 0.4) ? (r > 19 ? TRIM[k][2] : 0) : t < 0.06 ? WHITE : TRIM[k][2 + (floor(r / 4) % 2)];
        });
        plant(p, k, w - 10, d - 8, s, z, f);
        return;
      }
      case "bathhouse": {
        const top = hull(p, k, 7, 5, w - 8, d * 0.4, z, 13);
        crown(p, k, m, d * 0.23, top, d * 0.15, 17, s, f);
        const [cy, rx, ry] = [d * 0.68, w * 0.38, d * 0.21];
        p.field(3, w - 3, round(cy - ry), round(cy + ry), (x, y) => (hypot((x - m) / rx, (y - cy) / ry) > 1 ? NaN : z + 3), 3, (x, y, down) => {
          const e = hypot((x - m) / rx, (y - cy) / ry);
          return e > 0.88 || down ? MAIN[k][down ? 1 : 3] : (x * 3 + y * 2 + f * 3) % 13 === 0 ? WHITE : k === 4 ? [FIRE[1], R.lacquer[2]][(x + y) % 5 ? 0 : 1] : k === 1 ? R.lacquer[3] : k === 3 ? (hash(x, y, 3) > 0.9 ? WHITE : MANA) : R.water[4];
        });
        for (let i = 0; i < 4; i++) bubbles(p, m - 12 + i * 8, cy, z + 5, 18, 3, f + i);
        return;
      }
      case "station": {
        // The pressurised rail: a capsule in a glass pipe.
        const top = hull(p, k, 7, 5, w - 8, d * 0.4, z, 15);
        for (const x of [16, w - 17]) crown(p, k, x, d * 0.23, top, 6.4, 17, s + x, f);
        p.box(5, round(d * 0.5), z, w - 6, d - 6, z + 2, TRIM[k], 2);
        const [y, r] = [d - 14, 7];
        p.field(3, w - 3, y - r, y + r, (_x, b) => z + 4 + sqrt(max(0, 1 - ((b + 0.5 - y) / r) ** 2)) * r * 1.5, 4, (x, b, down) => {
          const t = (b + 0.5 - y) / r;
          const in2 = x > m - 17 + bob * 3 && x < m + 15 + bob * 3;
          if (x % 14 < 2) return STEEL[down ? 1 : 3];
          if (abs(t + 0.35) < 0.1) return WHITE;
          return in2 ? (t > 0.15 && x % 6 > 1 ? PAPER_LIT[2] : [R.lacquer[2], R.water[2], R.tile[2], GOLD][k - 1]) : R.water[t > 0.2 ? 3 : 4];
        });
        p.cast(3, y - r, z, w - 3, y + r, z + 12);
        return;
      }
      case "carousel": {
        p.turn(m, n, z, z + 4, () => w * 0.36, TRIM[k], 2);
        const spin = (f / 4) * (PI / 3);
        const ride = (i: number, far: boolean) => {
          const a = (i / 6) * PI * 2 + spin;
          const [x, y] = [m + cos(a) * w * 0.27, n + sin(a) * w * 0.27];
          if (x + y < m + n !== far) return;
          p.line([x, y, z + 4], [x, y, z + 28], GOLD);
          const up = z + 9 + ((i + f) % 2) * 3;
          // Seahorses.
          const c = [CORAL, GILT, R.water][i % 3];
          p.turn(x, y, up, up + 9, (t) => 1.4 + sin(t * PI) * 1.8, c, 2.6);
          orb(p, x + 1.6, y + 0.6, up + 8, 2.2, c, 2.8);
        };
        for (let i = 0; i < 6; i++) ride(i, true);
        p.turn(m, n, z + 4, z + 28, () => 4, MAIN[k], 3, (t, q) => ((floor(t * 6 + q * 2 + 9) & 1) === 0 ? TRIM[k][3] : 0));
        for (let i = 0; i < 6; i++) ride(i, false);
        p.turn(m, n, z + 28, z + 32, () => w * 0.38, MAIN[k], 2.4, (t, q) => (t < 0.5 ? (floor(q * 9 + 20) % 2 ? GOLD : WHITE) : 0));
        p.turn(m, n, z + 32, z + 47, (t) => w * 0.38 * sqrt(max(0, 1 - t * t)) + 0.5, k === 3 ? [R.tile[2], R.tile[3], MANA, WHITE] : CORAL, 2, (_t, q) => (floor((q + 1) * 5) % 2 ? WHITE : 0));
        crown(p, k, m, n, z + 46, 3, 12, s, f);
        return;
      }
      case "arena": {
        // Tank of the great show: rows of seats around clear water, and a whale that jumps.
        const seats = (far: boolean) => {
          for (let r = 3; r >= 0; r--) for (let i = 0; i < 40; i++) {
            const [a, q] = [(i / 40) * PI * 2, w * 0.29 + r * 3.4];
            if (cos(a) + sin(a) < -0.2 !== far) continue;
            const h = far ? 8 + r * 4 : 3 + r;
            const [x, y] = [m + cos(a) * q, n + sin(a) * q];
            p.turn(x, y, z, z + h, () => 2.4, MAIN[k], 2.6, (t) => (t > 0.85 ? TRIM[k][2] : 0));
            if ((i * 7 + r * 3) % 5 === 0) p.dot(x, y, z + h + 1 + ((i + f) % 2), [ROSE, GOLD, WHITE, MANA][(i + r) % 4]);
          }
        };
        seats(true);
        p.turn(m, n, z, z + 8, () => w * 0.25, GLASS, 1.6, (t, q) => (abs(q + 0.4) < 0.05 ? WHITE : t > 0.95 && (floor(abs(q) * 9 + f) % 4 === 0) ? WHITE : 0));
        const up = z + 8 + bob * 5;
        p.field(round(m - 9), round(m + 10), round(n - 5), round(n + 6), (x, y) => { const q = hypot((x - m) / 9, (y - n) / 5); return q > 1 ? NaN : up + sqrt(1 - q * q) * 6 + (x - m) * 0.5; }, 5, (x, _y, down) => (down > 2 ? WHITE : x > m + 5 ? R.tile[2] : R.tile[1]));
        for (const e of [-3, 3]) p.line([m - 8, n, up - 4], [m - 12, n + e, up - 5], R.tile[1]);
        sparks(p, m, n, 9, z + 8, 16, 7, f, [WHITE, R.water[5]]);
        seats(false);
        return;
      }
      case "altar": {
        p.turn(m, n, z, z + 5, () => w * 0.36, MAIN[k], 3, (t) => (t > 0.7 ? TRIM[k][2] : 0));
        p.turn(m, n, z + 5, z + 9, () => w * 0.24, MAIN[k], 3);
        // An open shell with a great pearl.
        const c = [R.sakura, STEEL, TRIM[3], GILT][k - 1];
        p.turn(m, n, z + 9, z + 13, (t) => 5 + t * 5, c, 2.6);
        orb(p, m, n, z + 13 + bob, 5.4, [R.sand[3], R.sand[4], WHITE, WHITE], 2.4, (t, q) => (hypot(q + 0.35, t - 0.72) < 0.18 ? ROSE : 0));
        for (let i = -8; i <= 8; i++) for (let q = 0; q < 17 - abs(i); q++) if (hypot(i, q) < 16) p.dot(m + i * 0.6 - 5, n - i * 0.6 - 5, z + 14 + q, q > 14 - abs(i) ? WHITE : i % 3 ? c[2] : c[1]);
        orb(p, m, n, z + 13 + bob, 5.4, [R.sand[3], R.sand[4], WHITE, WHITE], 2.4, (t, q) => (hypot(q + 0.35, t - 0.72) < 0.18 ? ROSE : 0));
        sparks(p, m, n, 8, z + 14, 16, 5, f, glow);
        return;
      }
      case "statue": {
        p.box(7, 7, z, w - 8, d - 8, z + 6, MAIN[k], 2, (q, _a, h) => (q !== "top" && h === z + 5 ? TRIM[k][2] : 0));
        const b = z + 6;
        const c = [GILT, STEEL, [R.tile[1], R.tile[2], R.tile[3], MANA, WHITE], [R.wood[0], R.wood[1], R.lamp[0], R.lamp[1], R.lamp[2]]][k - 1];
        if (k === 1) {
          // Seahorse.
          for (let i = 0; i < 26; i++) {
            const t = i / 26;
            p.turn(m + sin(t * 5.2) * 3.4, n, b + round(t * 22), b + round(t * 22) + 3, () => 1.2 + sin(t * PI) * 3, c, 2.6, () => (i % 4 === 0 ? c[1] : 0));
          }
          orb(p, m + 1, n, b + 22, 3.6, c, 2.8);
          p.line([m + 3, n + 1, b + 25], [m + 9, n + 1, b + 23], c[3]);
          p.line([m + 3, n + 1, b + 24], [m + 9, n + 1, b + 22], c[2]);
        } else if (k === 2) {
          // The first diver.
          for (const e of [-2, 2]) p.turn(m + e, n - e * 0.4, b, b + 9, () => 2, c, 2.4);
          p.turn(m, n, b + 9, b + 19, (t) => 4.6 - t, c, 2.6);
          orb(p, m, n, b + 18, 5, GILT, 2.4, (t, q) => (hypot(q, (t - 0.45) * 1.6) < 0.4 ? (hypot(q, (t - 0.45) * 1.6) < 0.26 ? MANA : R.wood[1]) : 0));
          p.line([m + 4, n, b + 15], [m + 9, n - 1, b + 22], c[3]);
        } else if (k === 3) {
          // Angler with its lamp.
          orb(p, m, n, b + 6, 8, c, 1.8, (t, q) => (t > 0.3 && t < 0.42 && q > -0.4 ? (floor(q * 12) % 2 ? WHITE : R.bark[0]) : hypot(q - 0.3, t - 0.66) < 0.11 ? GOLD : 0));
          for (let i = 0; i < 14; i++) p.dot(m + i * 0.8, n + 1, b + 22 + sin(i * 0.24) * 7, c[2]);
          orb(p, m + 11, n + 1, b + 19 + bob, 2.4, [MANA, WHITE, WHITE], 1);
        } else {
          // Trident of the keeper of the fire.
          for (const e of [0, 0.7]) p.line([m + e, n, b], [m + e, n, b + 36], c[2 + (e ? 0 : 1)]);
          for (const e of [-6, 0, 6]) for (let q = 0; q < 12; q++) p.dot(m + e * min(1, 0.4 + q * 0.12), n, b + 24 + q, c[3]), p.dot(m + e * min(1, 0.4 + q * 0.12) + 0.7, n, b + 24 + q, c[2]);
          p.turn(m, n, b, b + 8, (t) => 7 - t * 4, BASALT, 2.2, (_t, q) => (abs(q + 0.1) < 0.12 ? FIRE[1] : 0));
        }
        return;
      }
      case "cafe":
      case "loom":
      case "furnace": {
        const back = round(d * 0.52);
        const top = kind === "cafe" ? drum(p, k, m, back * 0.58, z, back * 0.44, 14) : hull(p, k, 7, 6, w - 8, back, z, 15);
        crown(p, k, m, back * 0.55, top, kind === "cafe" ? back * 0.4 : 7, 18, s, f);
        if (kind === "cafe") {
          for (const x of [9, w - 10]) {
            p.turn(x, d - 10, z, z + 4, () => 2.6, R.wood, 3);
            p.post(x, d - 10, z + 4, z + 13, STEEL, 2);
            p.turn(x, d - 10, z + 12, z + 17, (t) => 6 * sqrt(max(0, 1 - t * t)) + 0.4, k === 1 ? CORAL : TRIM[k], 2.4, (_t, q) => (floor((q + 1) * 4) % 2 ? WHITE : 0));
          }
          sign(p, "cup", m, back, z + 16);
        } else if (kind === "loom") {
          // Sea silk, dried in the current.
          for (const x of [10, w - 11]) p.post(x, d - 10, z, z + 19, R.wood, 2);
          p.box(9, d - 11, z + 18, w - 9, d - 8, z + 20, R.wood, 2);
          p.cloth(d - 8, 12, w - 12, z + 3, z + 18, (u, q) => (q < 1 + ((u + f) % 3) ? 0 : (u + q + f) % 6 === 0 ? WHITE : [R.sakura[4], R.water[4], MANA, GOLD][k - 1]));
          sign(p, "reel", m, back, z + 15);
        } else {
          p.turn(m, d - 13, z, z + 16, (t) => 8 - t * 4, k === 4 ? GILT : MAIN[k], 2.4, (t, q) => (hypot(q + 0.05, (t - 0.3) * 1.7) < 0.36 ? FIRE[(floor(t * 9) + f) % 3] : 0));
          for (let i = 0; i < 4; i++) crystal(p, 9 + i * 8, d - 6, z, 6, 1.6, GEMS[i % 3]);
          bubbles(p, m, d - 13, z + 16, 24, 8, f);
        }
        return;
      }
      case "palace": {
        for (const [x, y] of [[17, 17], [w - 18, 17]]) turret(p, k, x, y, z, 9, 60, s + x, f);
        tunnel(p, 18, w - 18, 17, z + 38, 5, k);
        turret(p, k, 15, n + 4, z, 7, 38, s + 1, f);
        const front = d - 20;
        const a = hull(p, k, 14, 22, w - 15, front, z, 26, 2);
        for (const x of [w * 0.26, w * 0.74]) crown(p, k, x, front - 12, a, 8.4, 22, s + 3, f);
        const b = drum(p, k, m, n - 2, a, w * 0.22, 20, 2);
        const c = drum(p, k, m, n - 2, b, w * 0.17, 13);
        crown(p, k, m, n - 2, c, w * 0.17, 46, s, f);
        for (const x of [16, w - 17]) turret(p, k, x, front - 2, z, 7.6, 38, s + 4, f);
        hatch(p, k, m, front, z, 9);
        for (let i = 0; i < 4; i++) p.box(round(m - 10 - i), front + i * 3, z, round(m + 11 + i), front + 3 + i * 3, z + 4 - i, MAIN[k], 3);
        for (const x of [m - 20, m + 20]) plant(p, k, x, d - 9, s + round(x), z, f);
        return;
      }
      default: {
        const big = tw > 4;
        const front = d - 14;
        if (big) for (const x of [13, w - 14]) turret(p, k, x, 13, z, 7, kind === "temple" ? 48 : 38, s + x, f);
        const top = hull(p, k, 9, 9, w - 10, front, z, big ? 24 : 16, big ? 2 : 1);
        if (kind === "temple") crown(p, k, m, n - 4, drum(p, k, m, n - 4, top, min(w, d) * 0.26, 12), min(w, d) * 0.25, 42, s, f);
        else if (kind === "theatre") crown(p, k, m, n - 4, top, min(w, d) * 0.33, 34, s, f);
        else if (kind === "academy" || kind === "hospital") crown(p, k, m, n - 4, drum(p, k, m, n - 4, top, min(w, d) * 0.2, 14), min(w, d) * 0.2, 24, s, f);
        else for (const [i, x] of [w * 0.3, w * 0.7].entries()) crown(p, k, x, n - 4, top, 7.4, 19, s + i, f);
        for (const x of [m - 11, m - 4, m + 4, m + 11]) p.turn(x, front + 5, z, z + 14, () => 1.4, k === 1 ? CORAL : TRIM[k], 2.8);
        p.box(round(m - 14), front, z + 14, round(m + 15), front + 8, z + 17, TRIM[k], 2);
        sign(p, { school: "book", academy: "shell", clinic: "cross", hospital: "heart", magistrate: "anchor", theatre: "mask", temple: "shell" }[kind as "school"], m, front + 8, z + 18 + (f % 2));
        door(p, m, front, z, 11, 9);
        plant(p, k, 9, d - 7, s, z, f);
        plant(p, k, w - 11, d - 7, s + 1, z, f);
      }
    }
  }, { frames: 4, fps: 3, room: 16 });
}
