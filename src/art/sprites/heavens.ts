import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Face, Pen } from "../piece";
import { orb, sparks } from "./glade";
import { draw, step, type Ramp } from "./homes";
import { crystal, door, GEMS, GOLD, MANA, ROSE } from "./moon";

/**
 * The land above the clouds has four provinces, each with a way of building of its own:
 * dawn (rose and gold, swept roofs), rainbow (white, round, striped domes), stars (deep blue, rings of gold) and storm (slate, stacked clouds, lightning).
 */
export type Sky = 1 | 2 | 3 | 4;
export type Hall = "home" | "shop" | "work";
export type Seat =
  | "school" | "academy" | "clinic" | "hospital" | "watchhouse" | "magistrate" | "firetower" | "bell" | "bathhouse" | "theatre" | "station" | "windmill"
  | "cafe" | "loom" | "furnace" | "palace" | "carousel" | "arena" | "temple" | "gate" | "altar" | "statue" | "pagoda";

const { sin, cos, PI, hypot, abs, sqrt, max, min, round, floor } = Math;
export const WHITE = R.plaster[3];
export const GILT: Ramp = [R.wood[2], R.lamp[0], R.lamp[1], R.lamp[2], WHITE];
const PEACH: Ramp = [R.sand[1], R.sand[2], R.sand[3], R.sand[4], WHITE];
const BLOSSOM: Ramp = [R.lacquer[0], R.lacquer[1], R.lacquer[2], R.lacquer[3], R.sand[3]];
const SLATE: Ramp = [R.stone[0], R.stone[1], R.stone[2], R.stone[3], R.stone[4]];
export const BOWS = [ROSE, FIRE[1], GOLD, R.foliage[4], MANA, R.tile[3]];

/** Cloud under a building. */
export const FLUFF: Record<Sky, Ramp> = {
  1: [R.sand[2], R.sand[3], R.sand[4], WHITE, WHITE],
  2: [R.stone[3], R.stone[4], R.plaster[2], WHITE, WHITE],
  3: [R.tile[1], R.tile[2], R.tile[3], R.tile[4], WHITE],
  4: SLATE,
};
export const TRIM: Record<Sky, Ramp> = { 1: GILT, 2: R.plaster, 3: GILT, 4: [R.water[1], R.water[2], R.water[3], R.water[4], R.water[5]] };
export const MAIN: Record<Sky, Ramp> = { 1: BLOSSOM, 2: R.plaster, 3: R.tile, 4: SLATE };
export const SPARK: Record<Sky, number> = { 1: ROSE, 2: MANA, 3: GOLD, 4: MANA };

export const puff = (p: Pen, k: Sky, x: number, y: number, z: number, r: number) => orb(p, x, y, z, r, FLUFF[k], 2.7);

/** Everything rests on a bank of cloud. */
export function bank(p: Pen, k: Sky, w: number, d: number, seed: number): void {
  const r = min(w, d) * 0.3;
  for (const [x, y] of [[w * 0.25, d * 0.25], [w * 0.75, d * 0.25], [w * 0.25, d * 0.75], [w * 0.5, d * 0.5]]) p.turn(x, y, 0, 3, () => r, FLUFF[k], 2.4);
  const n = max(3, round((w + d) / 11));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    puff(p, k, w * t, d - 5, 0, 4 + hash(i, seed, 1) * 2.4);
    puff(p, k, w - 5, d * t, 0, 4 + hash(i, seed, 2) * 2.4);
  }
  p.box(4, 4, 3, w - 5, d - 5, 5, k === 3 ? R.tile : k === 4 ? R.stone : R.plaster, k === 4 ? 2 : 3, (f, a, z) => {
    if (f !== "top") return TRIM[k][2];
    if (k === 1) return (a + z) % 12 === 0 ? R.sand[3] : (floor(a / 6) + floor(z / 6)) % 2 ? R.sand[4] : 0;
    if (k === 2) return hypot(a - w / 2, z - d / 2) % 9 < 1 ? R.tile[4] : 0;
    if (k === 3) return hash(a, z, 5) > 0.95 ? GOLD : R.tile[(a >> 3) % 2 === (z >> 3) % 2 ? 1 : 2];
    return a % 8 === 0 || z % 8 === 0 ? R.stone[1] : hash(a >> 3, z >> 3, seed) > 0.8 ? R.stone[4] : 0;
  });
}
const FLOOR = 5;

/** Paint for a wall with windows. */
function wall(k: Sky, f: Face, u: number, wide: number, z: number, h: number, floors: number): number {
  const each = h / floors;
  const q = z % each;
  const n = max(1, floor(wide / 10));
  const pitch = wide / n;
  const s = (u % pitch) - pitch / 2 + 0.5;
  if (z >= h - 2) return step(TRIM[k], k === 2 ? 1 : 2, f);
  if (k === 1) {
    if (abs(abs(s) - pitch / 2) < 1) return step(BLOSSOM, 2, f);
    if (q > each * 0.3 && q < each * 0.78 && abs(s) < 2.6) return abs(s) < 0.5 || abs(q - each * 0.54) < 0.5 ? R.lacquer[1] : PAPER_LIT[2];
    return q < 2 ? step(PEACH, 1, f) : step(R.plaster, 3, f);
  }
  if (k === 2) {
    if (hypot(s, max(0, q - each * 0.55) * 1.1) < 2.6 && q > each * 0.28 && q < each * 0.84) return abs(s) < 0.6 ? WHITE : [PAPER_LIT[2], MANA][floor(u / pitch) % 2];
    return q < 1.5 ? BOWS[floor(u / 4) % BOWS.length] : step(R.plaster, 3, f);
  }
  if (k === 3) {
    const e = abs(s) + abs(q - each * 0.52);
    if (e < 3.4) return e < 1.4 ? PAPER_LIT[2] : GOLD;
    return hash(floor(u), floor(z), 9) > 0.965 ? WHITE : step(R.tile, q < 2 ? 1 : 2, f);
  }
  if (abs(s) < 1.2 && q > each * 0.2 && q < each * 0.84) return PAPER_LIT[2];
  if (z % 6 === 0) return step(SLATE, 1, f);
  return abs(((u + floor(z / 6) * 3) % 9) - 4) < 0.6 && z % 6 < 5 ? step(SLATE, 1, f) : step(SLATE, 3, f);
}

/** Walls of a province over a rectangle. Returns where they end. */
export function walls(p: Pen, k: Sky, x0: number, y0: number, x1: number, y1: number, z0: number, h: number, floors = 1): number {
  [x0, y0, x1, y1, z0, h] = [x0, y0, x1, y1, z0, h].map(round);
  p.box(x0, y0, z0, x1, y1, z0 + h, k === 3 ? R.tile : k === 4 ? SLATE : R.plaster, 3, (f, a, z) => {
    if (f === "top") return k === 1 ? R.sand[3] : k === 2 ? R.tile[4] : k === 3 ? R.tile[1] : R.stone[2];
    const front = (f === "left") !== p.mirror;
    return wall(k, f, a - (front ? x0 : y0), front ? x1 - x0 : y1 - y0, z - z0, h, floors);
  });
  return z0 + h;
}
/** Round walls. */
export function drum(p: Pen, k: Sky, x: number, y: number, z0: number, r: number, h: number, floors = 1): number {
  const each = h / floors;
  p.turn(x, y, round(z0), round(z0 + h), (t) => (k === 4 ? r * (1.12 - t * 0.16) : r), k === 1 ? PEACH : MAIN[k], k === 3 ? 2.2 : 2.9, (t, f) => {
    const [z, q] = [t * h, (t * h) % each];
    if (z > h - 2) return TRIM[k][k === 2 ? 1 : 2];
    const lane = ((f + 1.1) * r) / 6;
    const s = (lane % 1) - 0.5;
    if (q > each * 0.3 && q < each * 0.75 && abs(s) < 0.24) return PAPER_LIT[2];
    if (k === 1) return abs(abs(s) - 0.5) < 0.1 ? BLOSSOM[2] : 0;
    if (k === 2) return q < 1.5 ? BOWS[floor(lane * 2) % BOWS.length] : 0;
    if (k === 3) return hash(floor(lane * 5), floor(z), 4) > 0.95 ? GOLD : 0;
    return floor(z) % 6 === 0 ? SLATE[1] : 0;
  });
  return round(z0 + h);
}

/** Ring that floats around something. Its far half has to be drawn first. */
function ring(p: Pen, x: number, y: number, z: number, r: number, far: boolean, slot: number, tilt = 0.28, turn = 0): void {
  const n = ceilTo(r * 9);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    const [dx, dy] = [cos(a) * r, sin(a) * r];
    if (dx + dy < 0 !== far) continue;
    p.dot(x + dx, y + dy, z + (dx - dy) * tilt, (i + round(turn * 8)) % 24 < 2 ? WHITE : slot);
  }
}
const ceilTo = (v: number) => Math.ceil(v);

/** Swept roof of the dawn: it bends up at its corners. */
function swept(p: Pen, cx: number, cy: number, rx: number, ry: number, z: number, h: number): void {
  p.field(floor(cx - rx), Math.ceil(cx + rx), floor(cy - ry), Math.ceil(cy + ry), (x, y) => {
    const [a, b] = [abs(x + 0.5 - cx) / rx, abs(y + 0.5 - cy) / ry];
    const m = max(a, b);
    return m > 1 ? NaN : z + h * (1 - m) ** 1.5 + 5 * (a * b) ** 5;
  }, 3, (x, y, down) => {
    const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
    const [a, b] = [abs(dx) / rx, abs(dy) / ry];
    const m = max(a, b);
    if (m > 0.93) return down ? BLOSSOM[0] : GOLD;
    if (abs(a - b) < 1.7 / max(rx, ry)) return R.lamp[2];
    const onY = b > a;
    const lit = (onY ? dy > 0 : dx > 0) ? onY !== p.mirror : false;
    return (onY ? x : y) % 4 === 0 ? BLOSSOM[lit ? 1 : 0] : floor(m * max(rx, ry)) % 5 === 0 ? BLOSSOM[lit ? 3 : 1] : BLOSSOM[lit ? 2 : 1];
  });
  p.cast(cx - rx * 0.8, cy - ry * 0.8, z, cx + rx * 0.8, cy + ry * 0.8, z + h * 0.6);
}

/** What ends a tower or crowns a hall. */
export function crown(p: Pen, k: Sky, x: number, y: number, z: number, r: number, h: number, seed = 0, f = 0): void {
  z = round(z);
  if (k === 1) {
    const tiers = h > 26 ? 3 : h > 15 ? 2 : 1;
    const each = h / (tiers + 0.6);
    for (let i = 0; i < tiers; i++) {
      const q = r * (1.5 - i * 0.36);
      if (i) p.box(round(x - q * 0.55), round(y - q * 0.55), round(z + each * i - each * 0.32), round(x + q * 0.55), round(y + q * 0.55), round(z + each * i + 1), R.plaster, 3, (s, a) => (s !== "top" && a % 4 === 0 ? BLOSSOM[2] : 0));
      swept(p, x, y, q, q, z + each * i, each * 0.95);
    }
    p.turn(x, y, round(z + h * 0.88), round(z + h), () => 0.8, GILT, 3);
    orb(p, x, y, round(z + h), 1.8, GILT, 3);
  } else if (k === 2) {
    p.turn(x, y, z, z + round(h * 0.75), (t) => r * 1.2 * sqrt(max(0, 1 - t * t)) + 0.4, R.plaster, 2.8, (t, q) => {
      const n = floor((q + 1) * 4 + t * 2 + seed) % (BOWS.length + 1);
      return q > 0.9 || n === BOWS.length ? 0 : BOWS[n];
    });
    p.turn(x, y, z + round(h * 0.75), z + h, () => 0.7, GILT, 3);
    orb(p, x, y, z + h, 1.7, [ROSE, WHITE, WHITE], 1);
  } else if (k === 3) {
    const top = z + round(h * 0.8);
    ring(p, x, y, z + h * 0.42, r * 1.75, true, GOLD, 0.25, f + seed);
    p.turn(x, y, z, top, (t) => r * 1.12 * sqrt(max(0, 1 - max(0, t * 1.08 - 0.08) ** 1.7)) + 0.4, R.tile, 1.9, (t, q) => (hash(round(q * r * 1.4), round(t * h * 0.7), seed + 3) > 0.9 ? (hash(round(q * 9), round(t * 9), 2) > 0.5 ? GOLD : WHITE) : t < 0.06 ? GOLD : 0));
    p.turn(x, y, top, z + h, () => 0.7, GILT, 3);
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) p.dot(x + a / 2, y - a / 2, z + h + 2 + b, abs(a) + abs(b) > 1 ? GOLD : WHITE);
    ring(p, x, y, z + h * 0.42, r * 1.75, false, GOLD, 0.25, f + seed);
  } else {
    // A small thunderhead, wider at its top, with a rod through it.
    const c = z + round(h * 0.2);
    p.turn(x, y, z, c + 2, (t) => r * (1 - t * 0.3), SLATE, 2.4);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2 + 0.4;
      puff(p, 4, x + cos(a) * r * 0.75, y + sin(a) * r * 0.75, c, r * 0.55);
    }
    orb(p, x, y, c + round(r * 0.5), r * 0.8, [R.stone[2], R.stone[3], R.stone[4], WHITE, WHITE], 2.7);
    p.turn(x, y, c + round(r * 1.9), z + h, () => 0.8, TRIM[4], 3);
    if (f % 4 !== 2) bolt(p, x + r * 0.9, y + r * 0.7, c + 1, 8);
  }
}
/** A small flash of lightning. */
export function bolt(p: Pen, x: number, y: number, z: number, h: number): void {
  for (let i = 0; i < h; i++) {
    const s = [0, 1, 2, 1, 0, 1, 2, 3][i % 8] - 1;
    p.dot(x + s / 2, y - s / 2, z - i, i % 3 ? GOLD : WHITE);
    p.dot(x + s / 2 + 0.5, y - s / 2 - 0.5, z - i, GOLD);
  }
}
function turret(p: Pen, k: Sky, x: number, y: number, z: number, r: number, h: number, seed: number, f = 0): void {
  crown(p, k, x, y, drum(p, k, x, y, z, r, h, max(1, round(h / 14))), r, round(r * 2.4 + 6), seed, f);
}
/** Part of a building that hangs in the air: its stones hover under it. */
function hover(p: Pen, k: Sky, x: number, y: number, z: number, r: number, f = 0): number {
  for (let i = 0; i < 7; i++) p.dot(x + cos(i * 2.4) * r * 0.6, y + sin(i * 2.4) * r * 0.6, z + 1 + ((i * 3 + f) % 6), i % 2 ? SPARK[k] : WHITE);
  const up = z + 7 + (f === 1 || f === 2 ? 1 : 0);
  p.turn(x, y, up, up + 4, (t) => r * (0.35 + t * 0.75), k === 3 ? R.tile : k === 4 ? SLATE : PEACH, 2.2, (t) => (t > 0.7 ? TRIM[k][k === 2 ? 1 : 2] : 0));
  return up + 4;
}

/** What grows in the yards. */
function plant(p: Pen, k: Sky, x: number, y: number, seed: number): void {
  const z = FLOOR;
  if (k === 1) {
    p.post(x, y, z, z + 5, R.wood, 1);
    orb(p, x, y, z + 4, 3.2 + (seed % 2), BLOSSOM, 3);
  } else if (k === 2) for (let i = 0; i < 4; i++) {
    const [a, h] = [i * 1.6 + seed, 3 + ((i + seed) % 3) * 2];
    for (let q = 0; q < h; q++) p.dot(x + cos(a) * 2, y + sin(a) * 2, z + q, R.foliage[3]);
    orb(p, x + cos(a) * 2, y + sin(a) * 2, z + h, 1.2, [BOWS[(i + seed) % 6], BOWS[(i + seed) % 6], WHITE], 1);
  }
  else if (k === 3) crystal(p, x, y, z, 7 + (seed % 3) * 2, 1.8, GEMS[2]);
  else {
    p.turn(x, y, z, z + 5, () => 1.1, R.stone, 1);
    puff(p, 4, x, y, z + 5, 2.8);
  }
}

const lights = (w: number, d: number): [number, number, number, number][] => [[w * 0.4, d - 3, 16, 14 + w * 0.16], [w - 4, d * 0.5, 16, 12 + d * 0.14]];

/** Pictures of signs over a door, on a 9x9 grid. */
const SIGN: Record<string, [string[], Record<string, number>]> = {
  book: [["wwww.wwww", "wsswwwssw", "wwwwrwwww", "wsswrwssw", "wwwwrwwww", "wsswrwssw", "wwwwrwwww", ".rrrrrrr."], { w: WHITE, s: R.stone[2], r: R.lacquer[2] }],
  star: [["....y....", "....y....", "...yyy...", "yyywwwyyy", ".yywwwyy.", "..ywwwy..", "..yyyyy..", ".yy...yy."], { y: GOLD, w: WHITE }],
  heart: [[".rr...rr.", "rwrr.rrrr", "rrrrrrrrr", "rrrrrrrrr", ".rrrrrrr.", "..rrrrr..", "...rrr...", "....r...."], { r: ROSE, w: WHITE }],
  cross: [["...rrr...", "...rrr...", "rrrrrrrrr", "rrrwwwrrr", "rrrrrrrrr", "...rrr...", "...rrr..."], { r: R.lacquer[2], w: WHITE }],
  scales: [["....y....", "yyyyyyyyy", "y...y...y", "y...y...y", "yyy.y.yyy", "yyy.y.yyy", "....y....", "..yyyyy.."], { y: GOLD }],
  mask: [["wwwwwwwww", "wddwwwddw", "wwwwwwwww", "wrwwwwwrw", "wwrrrrrww", ".wwwwwww.", "..wwwww.."], { w: WHITE, d: R.bark[0], r: R.lacquer[2] }],
  cup: [["..s..s...", "...s..s..", "wwwwwww..", "wwwwwwwww", "wwwwwww.w", "wwwwwwwww", ".wwwww...", "yyyyyyyy."], { w: WHITE, s: R.stone[4], y: GOLD }],
  reel: [["yyyyyyyyy", ".rrrrrrr.", ".rwrrrwr.", ".rrwrwrr.", ".rrrwrrr.", ".rrwrwrr.", ".rwrrrwr.", "yyyyyyyyy"], { y: GOLD, r: ROSE, w: WHITE }],
};
const sign = (p: Pen, name: string, x: number, y: number, z: number) => {
  const [art, ink] = SIGN[name];
  art.forEach((l, j) => [...l].forEach((c, i) => ink[c] && p.dot(x + i - 4, y, z + art.length - j, ink[c])));
};

/** Homes, shops and places of work, small to grand. */
export function hall(k: Sky, trade: Hall, tier: number, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const s = v * 5 + tier;
  return draw(`cloud.${k}.${trade}${tw}${td}`, [tw, td], 170, mirror, lights(w, d), (p, f) => {
    bank(p, k, w, d, s);
    const z = FLOOR;
    const front = d - (trade === "home" ? 9 : 12);
    const round2 = k === 2 || (k === 3 && v % 2 === 1);
    if (td === 1) {
      walls(p, k, 5, 3, w - 7, 9, z, 11);
      if (k === 1) swept(p, w / 2 - 1, 6.5, w / 2 - 2, 6, z + 11, 8);
      else crown(p, k, v % 2 ? 10 : w - 12, 6, z + 11, 4.6, 14, s, f);
    } else if (tier === 1) {
      const r = min(w, d) * 0.3;
      const x = tw > td ? w * 0.33 : w * 0.47;
      if (tw > td) {
        walls(p, k, w * 0.42, 8, w - 7, d - 11, z, 10);
        crown(p, k, w * 0.72, d * 0.4, z + 10, r * 0.62, 13, s + 1, f);
      }
      const top = round2 ? drum(p, k, x, d * 0.45, z, r, 12) : walls(p, k, x - r, d * 0.45 - r, x + r, d * 0.45 + r, z, 12);
      crown(p, k, x, d * 0.45, top, r * 0.86, 15 + (v % 3) * 4, s, f);
      door(p, x, round(d * 0.45 + r), z, 9, 7);
    } else if (tier === 2) {
      const top = walls(p, k, 7, 7, w - 9, front, z, 15);
      crown(p, k, w * (v % 2 ? 0.36 : 0.58), d * 0.42, top, min(w, d) * 0.22, 21, s, f);
      turret(p, k, v % 2 ? w - 12 : 11, front - 5, z, 5, 20 + (v % 3) * 5, s + 1, f);
      door(p, w * 0.48, front, z, 10, 8);
    } else if (tier === 3) {
      turret(p, k, 12, 12, z, 6, 40 + (v % 3) * 7, s + 1, f);
      const top = round2 ? drum(p, k, w * 0.52, d * 0.46, z, min(w, d) * 0.36, 24, 2) : walls(p, k, 8, 9, w - 9, front, z, 24, 2);
      const up = hover(p, k, w * 0.52, d * 0.44, top, min(w, d) * 0.22, f);
      crown(p, k, w * 0.52, d * 0.44, drum(p, k, w * 0.52, d * 0.44, up, min(w, d) * 0.17, 9), min(w, d) * 0.17, 20, s, f);
      if (v % 3) turret(p, k, w - 12, front - 5, z, 5, 24, s + 2, f);
      door(p, w * 0.46, round2 ? round(d * 0.46 + min(w, d) * 0.36) : front, z, 11, 9);
    } else {
      turret(p, k, 14, 14, z, 7, 50, s + 1, f);
      turret(p, k, w - 16, 14, z, 7, 42 + (v % 2) * 10, s + 2, f);
      const top = walls(p, k, 9, 13, w - 10, front, z, 26, 2);
      const m = walls(p, k, w * 0.27, 17, w * 0.73, front - 9, top, 13);
      const up = hover(p, k, w * 0.5, d * 0.45, m, min(w, d) * 0.2, f);
      crown(p, k, w * 0.5, d * 0.45, drum(p, k, w * 0.5, d * 0.45, up, min(w, d) * 0.16, 10), min(w, d) * 0.16, 24, s, f);
      turret(p, k, 12, front - 4, z, 6, 30, s + 3, f);
      turret(p, k, w - 14, front - 4, z, 6, v % 2 ? 36 : 28, s + 4, f);
      door(p, w * 0.5, front, z, 13, 11);
    }
    if (trade === "shop") {
      const y = td === 1 ? 9 : front;
      const [a, b] = td === 1 ? [5, w - 8] : [9, round(w * 0.42)];
      p.field(a, b, y, y + 6, (_x, q) => z + 12 - (q - y) * 0.6, 2, (x, _y, e) => (e ? MAIN[k][1] : k === 2 ? BOWS[(x >> 2) % 6] : (x >> 2) % 2 ? WHITE : [ROSE, 0, GOLD, MANA][k - 1]));
      p.box(a + 1, y + 1, z, b - 1, y + 5, z + 5, R.wood, 2, (q, u, h) => (q === "top" ? BOWS[floor(hash(u >> 1, h >> 1, s) * 6)] : 0));
      p.post(w - 7, d - 7, z, z + 18, TRIM[k], 2);
      orb(p, w - 7, d - 7, z + 18, 3, [SPARK[k], SPARK[k], WHITE], 1);
    } else if (trade === "work") {
      if (tier > 1) {
        // Balls of light roll through a press of rings.
        const [x, y] = [w - 11, d - 9];
        ring(p, x, y, z + 11, 6, true, TRIM[k][2], 0, f);
        orb(p, x, y, z + 6 + [0, 1, 2, 1][f % 4], 3.6, [SPARK[k], SPARK[k], WHITE], 1.2);
        ring(p, x, y, z + 11, 6, false, TRIM[k][2], 0, f);
        p.turn(x, y, z, z + 5, (t) => 4 - t * 2, MAIN[k], 2);
        sparks(p, x, y, 6, z + 14, 16, 4, f, [SPARK[k], WHITE]);
      }
      for (let i = 0; i <= tier; i++) p.box(6 + i * 7, d - 9, z, 11 + i * 7, d - 5, z + 4 + (i % 2) * 2, i % 2 ? TRIM[k] : R.wood, 2, (q) => (q === "top" ? [SPARK[k], WHITE][i & 1] : 0));
    } else if (td > 1) for (let i = 0; i < tier; i++) plant(p, k, 8 + i * (w / (tier + 1)), d - 7, s + i);
  }, trade === "work" ? { frames: 4, fps: 5, room: 14 } : { room: 14 });
}

/** Fields above the clouds: sun melons, rainbow tulips, star grapes and thunder lotus. The last kind has trees. */
export function field(k: Sky, tier: number, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const z = FLOOR;
  return draw(`cloud.${k}.farm${tier}`, [tw, td], 110, mirror, lights(w, d).slice(0, tier > 1 ? 2 : 0), (p) => {
    bank(p, k, w, d, v);
    if (tier === 4) {
      for (let y = 10; y < d - 6; y += 14) for (let x = 11; x < w - 6; x += 14) {
        const n = x * 3 + y + v;
        p.turn(x, y, z, z + 11, () => 1.5, k === 4 ? R.stone : R.wood, 2);
        orb(p, x, y, z + 9, 6 + (n % 2), [R.foliage, R.crop, R.tile, FLUFF[4]][k - 1], 2.8);
        for (let i = 0; i < 5; i++) orb(p, x + cos(i * 1.3 + n) * 5 + 1, y + sin(i * 1.3 + n) * 5 + 1, z + 11 + ((i * 3) % 7), 1.4, k === 2 ? [BOWS[i % 6], BOWS[i % 6], WHITE] : [SPARK[k], SPARK[k], WHITE], 1);
      }
      return;
    }
    const y0 = tier === 1 ? 7 : round(d * 0.48);
    if (tier > 1) {
      const top = walls(p, k, 8, 7, w * 0.5, d * 0.42, z, 14);
      crown(p, k, w * 0.29, d * 0.24, top, d * 0.14, 17, v);
      turret(p, k, w * 0.7, d * 0.24, z, 5.5, tier > 2 ? 32 : 18, v + 1);
      if (tier > 2) turret(p, k, w * 0.87, d * 0.24, z, 5, 20, v + 2);
    }
    for (let y = y0; y < d - 9; y += 9) {
      p.box(7, y, z, w - 8, y + 6, z + 2, k === 3 ? R.tile : k === 4 ? R.stone : R.earth, 1);
      for (let x = 11; x < w - 9; x += 7) {
        const n = x + y + v;
        if (k === 1) orb(p, x, y + 3, z + 2, 2.2 + (n % 2) * 0.7, GILT, 2.6, (_t, q) => (abs((q * 2.4 + 9) % 1) < 0.2 ? R.lamp[0] : 0));
        else if (k === 4) {
          p.turn(x, y + 3, z + 2, z + 6, (t) => 1 + t * 2.4, [R.water[2], R.water[3], MANA], 1.4);
          if (n % 3 === 0) p.dot(x, y + 3, z + 7, GOLD);
        } else {
          const h = 4 + (n % 3);
          for (let i = 0; i < h; i++) p.dot(x, y + 3, z + 2 + i, R.foliage[3]);
          if (k === 2) p.turn(x, y + 3, z + h + 1, z + h + 4, () => 1.4, [BOWS[(floor(x / 7) + v) % 6], BOWS[(floor(x / 7) + v) % 6], WHITE], 1);
          else for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) p.dot(x + a / 2, y + 3 - a / 2, z + h + 3 + b, a || b ? GOLD : WHITE);
        }
      }
    }
  }, { room: 14 });
}

/** What serves everybody, and the wonders of the land above the clouds. */
export function seat(k: Sky, kind: Seat, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const z = FLOOR;
  const s = v * 7 + tw;
  const [m, n] = [w / 2 - 0.5, d / 2 - 0.5];
  const still = kind === "gate" || kind === "pagoda";
  return draw(`cloud.${k}.${kind}`, [tw, td], kind === "palace" || kind === "pagoda" ? 210 : 175, mirror, kind === "gate" ? [[m, 8, 26, 24]] : lights(w, d), (p, f) => {
    const glow = [SPARK[k], SPARK[k], WHITE];
    const bob = [0, 1, 2, 1][f % 4];
    if (kind !== "gate") bank(p, k, w, d, s);
    switch (kind) {
      case "gate": {
        for (const x of [9, w - 10]) for (const [dx, dy, r] of [[-4, 0, 4], [4, -1, 4], [0, 3, 4.6]]) puff(p, k, x + dx, 8 + dy, 0, r);
        for (const x of [9, w - 10]) drum(p, k, x, 8, 5, 4, 30, 2);
        if (k === 1) swept(p, m, 8, w / 2 + 1, 8, 36, 9);
        else {
          p.cloth(8, 5, round(w - 6), 33, 40, (u, q) => (q > 4 || q < 1 ? TRIM[k][2] : k === 2 ? BOWS[floor(u / 5) % 6] : k === 3 ? ((u * 7 + q * 3) % 11 === 0 ? GOLD : R.tile[1]) : u % 6 < 1 ? SLATE[1] : SLATE[3]));
          p.box(5, 4, 40, w - 6, 9, 42, TRIM[k], 2);
          for (const x of [9, w - 10]) crown(p, k, x, 7, 42, 3.4, 13, s);
        }
        sign(p, ["star", "heart", "star", "scales"][k - 1], m, 10, k === 1 ? 24 : 21);
        return;
      }
      case "pagoda": {
        let [at, r] = [z, min(w, d) * 0.3];
        const floors = 4 + (v % 2);
        for (let i = 0; i < floors; i++) {
          at = k === 2 || k === 3 ? drum(p, k, m, n, at, r, 13) : walls(p, k, m - r, n - r, m + r, n + r, at, 13);
          if (k === 1) swept(p, m, n, r * 1.5, r * 1.5, at - 1, 8);
          else p.turn(m, n, at - 1, at + 4, (t) => r * (1.55 - t * 0.55), k === 2 ? [BOWS[i % 6], BOWS[i % 6], WHITE] : k === 3 ? GILT : FLUFF[4], k === 2 ? 0.8 : 2.4);
          at += k === 1 ? 5 : 4;
          r *= 0.85;
        }
        crown(p, k, m, n, at, r, 24, s);
        door(p, m, round(n + min(w, d) * 0.3), z, 9, 7);
        return;
      }
      case "watchhouse":
        crown(p, k, m, n - 2, drum(p, k, m, n - 2, z, 7, 26, 2), 6, 18, s, f);
        door(p, m, round(n + 5), z, 9, 7);
        p.line([m + 7, n + 6, z + 14], [m + 7, n + 6, z + 1], R.wood[2]);
        p.turn(m + 7, n + 6, z + 14, z + 19, (t) => 2 * (1 - t) + 0.3, R.tile, 3);
        return;
      case "firetower": {
        const top = drum(p, k, m, n - 2, z, 5.6, 40, 3);
        p.turn(m, n - 2, top, top + 4, (t) => 6 + t * 3, TRIM[k], 2);
        // A little cloud that rains on command.
        for (const [x, y, r] of [[-5, 0, 4], [5, -2, 4], [0, 2, 5]]) puff(p, 2, m + x, n - 2 + y, top + 9 + bob, r);
        for (let i = 0; i < 8; i++) p.dot(m - 7 + i * 2, n, top + 8 - ((i * 5 + f * 2) % 8), MANA);
        return;
      }
      case "bell": {
        for (const [x, y] of [[8, 8], [w - 9, 8], [8, d - 9], [w - 9, d - 9]]) p.turn(x, y, z, z + 28, () => 1.9, k === 1 ? BLOSSOM : k === 2 ? R.plaster : MAIN[k], 2.8);
        p.turn(m + (f === 1 ? 1 : f === 3 ? -1 : 0), n, z + 11, z + 25, (t) => (t < 0.14 ? 6.6 : 5.8 - t * 3.2), k === 4 ? TRIM[4] : GILT, 2.6);
        if (k === 1) swept(p, m, n, w * 0.52, d * 0.52, z + 28, 14);
        else crown(p, k, m, n, z + 28, w * 0.27, 22, s, f);
        return;
      }
      case "windmill": {
        drum(p, k, m, n - 5, z, 8, 34, 2);
        crown(p, k, m, n - 5, z + 34, 7, 18, s, f);
        const [cx, cy, cz] = [round(m), round(n + 6), z + 30];
        p.iso.planeY(cy, cx - 21, cx + 22, cz - 21, cz + 22, (x, q) => {
          const [a, b] = [x - cx, q - cz];
          const r = hypot(a, b);
          if (r > 21) return 0;
          if (r < 2.4) return GOLD;
          const t = ((((Math.atan2(b, a) - (f / 4) * (PI / 2)) / (PI / 2)) % 1) + 1) % 1;
          // Feathers for sails.
          const wide = 0.1 + 0.22 * sin((r / 21) * PI);
          return t > wide * 1.7 ? 0 : t < 0.04 ? TRIM[k][k === 2 ? 1 : 2] : k === 2 ? BOWS[floor(r / 3.6) % 6] : floor(r + t * 9) % 4 === 0 ? MAIN[k][3] : k === 3 ? R.tile[4] : WHITE;
        });
        door(p, m, round(n + 3), z, 9, 7);
        plant(p, k, w - 10, d - 8, s);
        return;
      }
      case "bathhouse": {
        const top = walls(p, k, 7, 5, w - 8, d * 0.4, z, 13);
        crown(p, k, m, d * 0.23, top, d * 0.13, 17, s, f);
        const [cy, rx, ry] = [d * 0.68, w * 0.36, d * 0.2];
        for (let i = 0; i < 12; i++) puff(p, k, m + cos((i / 12) * PI * 2 + 3.9) * rx * 1.05, cy + sin((i / 12) * PI * 2 + 3.9) * ry * 1.05, z - 2, 3);
        p.field(3, w - 3, round(cy - ry), round(cy + ry), (x, y) => (hypot((x - m) / rx, (y - cy) / ry) > 0.92 ? NaN : z + 2), 2, (x, y) => ((x * 3 + y * 2 + f * 3) % 13 === 0 ? WHITE : k === 1 ? [R.sand[3], R.lacquer[3]][(x + y) % 9 ? 0 : 1] : k === 2 ? BOWS[floor(hypot((x - m) / rx, (y - cy) / ry) * 6) % 6] : k === 3 ? (hash(x, y, 3) > 0.93 ? GOLD : R.tile[1]) : R.water[4]));
        for (let i = 0; i < 6; i++) p.dot(m - 14 + i * 6, cy, z + 5 + ((i * 5 + f * 3) % 17), WHITE);
        return;
      }
      case "station": {
        const top = walls(p, k, 7, 5, w - 8, d * 0.4, z, 15);
        for (const x of [16, w - 17]) crown(p, k, x, d * 0.23, top, 6, 17, s + x, f);
        p.box(5, round(d * 0.52), z, w - 6, d - 7, z + 3, TRIM[k], 2);
        // The train is a string of clouds behind a bird of light.
        for (let i = 0; i < 3; i++) {
          const x = m - 17 + i * 14;
          for (const e of [-4, 4]) puff(p, 2, x + e, d - 14, z + 4 + ((bob + i) % 3), 4);
          p.box(round(x - 5), d - 18, z + 9 + ((bob + i) % 3), round(x + 6), d - 10, z + 16 + ((bob + i) % 3), k === 2 ? [BOWS[i * 2], BOWS[i * 2], WHITE] : MAIN[k], k === 2 ? 0 : 2, (q, a, h) => (q !== "top" && h > z + 11 && h < z + 16 && a % 4 ? PAPER_LIT[2] : 0));
        }
        crystal(p, m + 22, d - 14, z + 9 + bob, 9, 2.4, GEMS[2]);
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
          orb(p, x, y, up, 4, FLUFF[2], 3);
          orb(p, x + 3, y + 1, up + 4, 2.2, i % 2 ? [ROSE, ROSE, WHITE] : [MANA, MANA, WHITE], 1.4);
        };
        for (let i = 0; i < 6; i++) ride(i, true);
        p.turn(m, n, z + 4, z + 28, () => 4, k === 2 ? R.plaster : MAIN[k], 3, (t, q) => ((floor(t * 6 + q * 2 + 9) & 1) === 0 ? BOWS[floor(t * 6) % 6] : 0));
        for (let i = 0; i < 6; i++) ride(i, false);
        p.turn(m, n, z + 28, z + 32, () => w * 0.38, MAIN[k], 2.4, (t, q) => (t < 0.5 ? (floor(q * 9 + 20) % 2 ? GOLD : WHITE) : 0));
        p.turn(m, n, z + 32, z + 46, (t) => w * 0.38 * (1 - t) ** 0.9 + 0.5, k === 3 ? R.tile : BLOSSOM, 2.6, (_t, q) => (floor((q + 1) * 5) % 2 ? (k === 2 ? BOWS[floor((q + 1) * 2.9) % 6] : WHITE) : 0));
        crown(p, k, m, n, z + 45, 3, 13, s, f);
        return;
      }
      case "arena": {
        // Rows of seats, high at the back, around a floor of light.
        const seats = (far: boolean) => {
          for (let r = 3; r >= 0; r--) {
            const q = w * 0.29 + r * 3.4;
            for (let i = 0; i < 40; i++) {
              const a = (i / 40) * PI * 2;
              const [x, y] = [m + cos(a) * q, n + sin(a) * q];
              if (cos(a) + sin(a) < -0.2 !== far) continue;
              const h = far ? 8 + r * 4 : 3 + r;
              p.turn(x, y, z, z + h, () => 2.4, k === 2 ? [R.plaster[2], WHITE, WHITE] : MAIN[k], 2.6, (t) => (t > 0.85 ? (k === 2 ? BOWS[(i >> 2) % 6] : TRIM[k][2]) : 0));
              if ((i * 7 + r * 3) % 5 === 0) p.dot(x, y, z + h + 1 + ((i + f) % 2), [ROSE, GOLD, WHITE, MANA][(i + r) % 4]);
            }
          }
        };
        seats(true);
        p.turn(m, n, z, z + 2, () => w * 0.25, [SPARK[k], WHITE, WHITE], 1, (_t, q) => (floor(abs(q) * 6 + f / 2) % 2 ? FLUFF[k][2] : 0));
        orb(p, m, n, z + 14 + bob, 4, glow, 1.2);
        sparks(p, m, n, 12, z + 4, 22, 9, f, [SPARK[k], WHITE]);
        seats(false);
        for (const [x, y] of [[8, d - 9], [w - 9, 8]]) crown(p, k, x, y, drum(p, k, x, y, z, 3.4, 22), 3.4, 13, s, f);
        return;
      }
      case "altar": {
        p.turn(m, n, z, z + 5, () => w * 0.36, MAIN[k], 3, (t) => (t > 0.7 ? TRIM[k][2] : 0));
        p.turn(m, n, z + 5, z + 9, () => w * 0.24, MAIN[k], 3);
        const up = z + 16 + bob;
        ring(p, m, n, up + 8, 11, true, TRIM[k][3], 0.4, f);
        if (k === 1) orb(p, m, n, up, 7, [FIRE[0], FIRE[1], FIRE[2]], 1.4);
        else if (k === 2) p.turn(m, n, up, up + 16, (t) => 6 * (1 - abs(t * 2 - 1)) + 0.4, R.plaster, 3, (t, q) => BOWS[floor(t * 6) % 6] * (abs(q) < 0.7 ? 1 : 0));
        else if (k === 3) crystal(p, m, n, up, 18, 5, GEMS[2]);
        else {
          for (const [x, y, r] of [[-4, 0, 4], [4, 0, 4], [0, 2, 5]]) puff(p, 4, m + x, n + y, up + 6, r);
          bolt(p, m + 2, n + 4, up + 6, 14);
        }
        ring(p, m, n, up + 8, 11, false, TRIM[k][3], 0.4, f);
        return;
      }
      case "statue": {
        p.box(7, 7, z, w - 8, d - 8, z + 6, MAIN[k], 2, (q, a, h) => (q !== "top" && h === z + 5 ? TRIM[k][2] : 0));
        const c = k === 1 ? GILT : k === 2 ? R.plaster : k === 3 ? R.tile : TRIM[4];
        const b = z + 6;
        if (k === 1) {
          // Rooster of the dawn.
          p.turn(m, n, b, b + 6, () => 1.4, c, 2);
          for (let i = 0; i < 4; i++) for (let q = 0; q < 13; q++) p.dot(m - 5 - sin(q * 0.24) * (4 + i * 1.6), n, b + 9 + q * (1 - i * 0.13), [ROSE, GOLD, BLOSSOM[2], R.lamp[0]][i]);
          p.turn(m, n, b + 5, b + 17, (t) => 6.4 * sqrt(max(0.06, 1 - (t * 2 - 1) ** 2)), c, 2.6);
          p.turn(m + 4, n, b + 13, b + 25, (t) => 3.4 - t * 0.8, c, 2.8);
          p.turn(m + 4, n, b + 25, b + 29, (t) => 2 - t, BLOSSOM, 2.4);
          p.line([m + 7, n + 1, b + 22], [m + 10, n + 1, b + 21], R.lamp[0]);
          p.dot(m + 6.5, n + 2, b + 23, R.bark[0]);
        } else if (k === 2) {
          // A whale that carries a rainbow.
          p.field(round(m - 12), round(m + 13), round(n - 6), round(n + 7), (x, y) => { const q = hypot((x - m) / 12, (y - n) / 6); return q > 1 ? NaN : b + 5 + sqrt(1 - q * q) * 9; }, 5, (x, _y, down) => (down > 2 ? WHITE : x > m + 7 ? R.water[3] : R.water[4]));
          p.cloth(round(n), round(m - 12), round(m + 13), b + 11, b + 30, (u, q) => { const r = hypot(u - 12, q); const i = floor((r - 7) / 1.4); return i >= 0 && i < 6 ? BOWS[5 - i] : 0; });
          p.dot(m + 8, n + 4, b + 8, R.bark[0]);
        } else if (k === 3) {
          // Somebody who reaches for a star.
          p.turn(m, n, b, b + 20, (t) => 5.4 - t * 2.6, c, 2.6);
          orb(p, m, n, b + 19, 3, c, 3.4);
          p.line([m + 1, n, b + 17], [m + 5, n - 3, b + 28], c[3]);
          p.line([m + 1.5, n, b + 17], [m + 5.5, n - 3, b + 28], c[2]);
          sign(p, "star", m + 5, n - 3, b + 28 + bob);
        } else {
          // Drummer of the thunder, with drums in a ring.
          for (let i = 0; i < 7; i++) {
            const a = PI * (i / 6);
            orb(p, m + cos(a) * 11, n - 3, b + 11 + sin(a) * 14, 2.4, [R.lacquer[1], R.lacquer[2], WHITE], 1.4);
          }
          p.turn(m, n, b, b + 15, (t) => 4.6 - abs(t - 0.6) * 3, c, 2.6);
          orb(p, m, n, b + 15, 3.4, c, 3);
          for (const e of [-1, 1]) {
            p.line([m, n + 1, b + 13], [m + e * 8, n + 1, b + 18 + (f % 2) * 2 * e], c[3]);
            p.turn(m + e * 2, n, b + 21, b + 24, (t) => 1 - t, GILT, 3);
          }
        }
        return;
      }
      case "cafe":
      case "loom":
      case "furnace": {
        const back = round(d * 0.52);
        const top = kind === "cafe" ? drum(p, k, m, back * 0.58, z, back * 0.42, 13) : walls(p, k, 7, 6, w - 8, back, z, 15);
        crown(p, k, m, back * 0.55, top, kind === "cafe" ? back * 0.36 : 7, 17, s, f);
        if (kind === "cafe") {
          for (const x of [9, w - 10]) {
            p.turn(x, d - 10, z, z + 4, () => 2.6, R.wood, 3);
            p.post(x, d - 10, z + 4, z + 13, GILT, 2);
            p.turn(x, d - 10, z + 12, z + 17, (t) => 6 * (1 - t) + 0.4, k === 2 ? BLOSSOM : MAIN[k], 3, (_t, q) => (floor((q + 1) * 4) % 2 ? WHITE : 0));
          }
          sign(p, "cup", m, back, z + 15);
        } else if (kind === "loom") {
          // Light is woven into cloth.
          for (const x of [10, w - 11]) p.post(x, d - 10, z, z + 19, R.wood, 2);
          p.box(9, d - 11, z + 18, w - 9, d - 8, z + 20, R.wood, 2);
          p.cloth(d - 8, 12, w - 12, z + 3, z + 18, (u, q) => (q > 10 - ((u + f) % 3) ? (u % 2 ? WHITE : 0) : k === 2 ? BOWS[floor(q / 2) % 6] : (u + q) % 5 === 0 ? SPARK[k] : MAIN[k][q % 4 ? 2 : 3]));
          sign(p, "reel", m, back, z + 15);
        } else {
          p.turn(m, d - 13, z, z + 16, (t) => 8 - t * 4, k === 2 ? PEACH : MAIN[k], 2.4, (t, q) => (hypot(q + 0.05, (t - 0.3) * 1.7) < 0.36 ? FIRE[(floor(t * 9) + f) % 3] : 0));
          for (let i = 0; i < 4; i++) orb(p, 9 + i * 8, d - 7, z, 1.8, [BOWS[i], BOWS[i], WHITE], 1.2);
          sparks(p, m, d - 13, 5, z + 16, 18, 6, f, [FIRE[1], FIRE[2]]);
        }
        return;
      }
      case "palace": {
        for (const [x, y] of [[16, 16], [w - 17, 16]]) turret(p, k, x, y, z, 8, 62, s + x, f);
        turret(p, k, 15, n + 4, z, 6, 40, s + 1, f);
        const front = d - 20;
        const a = walls(p, k, 14, 20, w - 15, front, z, 28, 2);
        for (const x of [w * 0.28, w * 0.72]) crown(p, k, x, front - 12, a, 8, 22, s + 3, f);
        const b = walls(p, k, w * 0.28, 24, w * 0.72, front - 16, a, 22, 2);
        const up = hover(p, k, m, n - 6, b, w * 0.17, f);
        const c = drum(p, k, m, n - 6, up, w * 0.13, 14);
        ring(p, m, n - 6, c + 2, w * 0.24, true, TRIM[k][3], 0.12, f);
        crown(p, k, m, n - 6, c, w * 0.13, 34, s, f);
        ring(p, m, n - 6, c + 2, w * 0.24, false, TRIM[k][3], 0.12, f);
        for (const x of [16, w - 17]) turret(p, k, x, front - 2, z, 7, 40, s + 4, f);
        door(p, m, front, z, 16, 13);
        for (let i = 0; i < 4; i++) p.box(round(m - 10 - i), front + i * 3, z, round(m + 11 + i), front + 3 + i * 3, z + 4 - i, PEACH, 3);
        for (const x of [m - 18, m + 18]) plant(p, k, x, d - 10, s + x);
        return;
      }
      default: {
        const big = tw > 4;
        const front = d - 14;
        if (big) for (const x of [13, w - 14]) turret(p, k, x, 13, z, 6.5, kind === "temple" ? 48 : 40, s + x, f);
        const top = walls(p, k, 9, 9, w - 10, front, z, big ? 26 : 17, big ? 2 : 1);
        if (kind === "temple") {
          const up = walls(p, k, w * 0.26, 13, w * 0.74, front - 9, top, 12);
          crown(p, k, m, n - 4, up, min(w, d) * 0.21, 40, s, f);
        } else if (kind === "theatre") {
          if (k === 1) swept(p, m, n - 3, w * 0.45, d * 0.38, top, 24);
          else crown(p, k, m, n - 4, top, min(w, d) * 0.3, 32, s, f);
        } else if (kind === "academy" || kind === "hospital") {
          const up = hover(p, k, m, n - 4, top, min(w, d) * 0.2, f);
          crown(p, k, m, n - 4, drum(p, k, m, n - 4, up, min(w, d) * 0.16, 9), min(w, d) * 0.16, 22, s, f);
        } else {
          crown(p, k, w * 0.3, n - 4, top, 7, 19, s, f);
          crown(p, k, w * 0.7, n - 4, top, 7, 19, s + 1, f);
        }
        for (const x of [m - 11, m - 4, m + 4, m + 11]) p.turn(x, front + 5, z, z + 14, () => 1.4, k === 1 ? BLOSSOM : k === 2 ? R.plaster : TRIM[k], 2.8);
        p.box(round(m - 14), front, z + 14, round(m + 15), front + 8, z + 17, TRIM[k], 2);
        sign(p, { school: "book", academy: "star", clinic: "cross", hospital: "heart", magistrate: "scales", theatre: "mask", temple: "star" }[kind as "school"], m, front + 8, z + 18 + (f % 2));
        plant(p, k, 9, d - 7, s);
        plant(p, k, w - 11, d - 7, s + 1);
      }
    }
  }, still ? { room: 16 } : { frames: 4, fps: 4, room: 16 });
}
