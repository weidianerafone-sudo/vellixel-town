import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Face, Pen } from "../piece";
import { draw, step, type Ramp } from "./homes";
import { crystal, door, GEMS, GOLD, MANA, pane, ROSE } from "./moon";

/**
 * Four far corners of the magic world, each with a way of building of its own: ice, embers, the bottom of the sea, and the sky.
 * A kingdom has the same kinds of buildings as a town, on the same plots.
 */

/** 1 ice, 2 embers, 3 sea, 4 sky. */
export type Realm = 1 | 2 | 3 | 4;
export type Trade =
  | "home" | "shop" | "work" | "farm"
  | "school" | "academy" | "clinic" | "hospital" | "watchhouse" | "magistrate" | "firetower" | "bell" | "bathhouse" | "theatre" | "station" | "windmill";

const { sin, cos, PI, hypot, abs, sqrt, max, min, round, floor } = Math;
const WHITE = R.plaster[3];
const ICE: Ramp = [R.water[2], R.water[3], R.water[4], R.water[5], R.plaster[3]];
const COAL: Ramp = [R.bark[0], R.bark[0], R.bark[1], R.bark[2], R.bark[3]];
/** Coral. Blossom colours follow the seasons, so it is mixed from others. */
const PEARL: Ramp = [R.lacquer[1], R.lacquer[2], R.lacquer[3], R.sand[3], R.plaster[3]];
const GILT: Ramp = [R.wood[2], R.lamp[0], R.lamp[1], R.lamp[2], R.plaster[3]];
const CLOUD: Ramp = [R.stone[3], R.stone[4], R.plaster[2], R.plaster[3], R.plaster[3]];

/** Colour of a wall at a place, seen from the front or the side. */
function wallOf(k: Realm, f: Face, u: number, z: number, seed: number): number {
  if (k === 1) {
    const row = floor(z / 5);
    return z % 5 === 0 || (u + (row % 2) * 4) % 8 === 0 ? step(ICE, 1, f) : step(ICE, hash(floor((u + (row % 2) * 4) / 8), row, seed) > 0.6 ? 3 : 2, f);
  }
  if (k === 2) {
    const a = hash(u >> 2, z >> 2, seed);
    const crack = abs(((u * 0.7 + sin(z * 0.5 + seed) * 3 + 90) % 13) - 6) < 0.7 && hash(z >> 3, u >> 4, seed) > 0.35;
    return crack ? (z % 5 ? FIRE[1] : FIRE[2]) : step(COAL, a > 0.7 ? 3 : 2, f);
  }
  if (k === 3) return hash(u >> 1, z >> 1, seed) > 0.86 ? step(PEARL, 1, f) : step(PEARL, 2 + (sin(u * 0.5) * cos(z * 0.4) > 0.3 ? 1 : 0), f);
  return z % 9 === 0 ? step(R.plaster, 1, f) : u % 10 < 2 ? step(R.plaster, 2, f) : step(R.plaster, 3, f);
}
const glow = (k: Realm) => (k === 1 ? MANA : k === 2 ? FIRE[1] : k === 3 ? MANA : GOLD);
const TRIM: Record<Realm, Ramp> = { 1: R.tile, 2: R.lacquer, 3: R.water, 4: GILT };

/** Walls with a row of windows on each floor, and a rim on top. */
function hall(p: Pen, k: Realm, x0: number, y0: number, x1: number, y1: number, z0: number, h: number, seed: number, floors = 1): number {
  [x0, y0, x1, y1] = [x0, y0, x1, y1].map(round);
  const each = h / floors;
  p.box(x0, y0, z0, x1, y1, z0 + h, k === 2 ? R.bark : R.plaster, 3, (f, a, zz) => {
    if (f === "top") return k === 1 ? (hash(a >> 1, zz >> 1, 3) > 0.8 ? R.water[5] : WHITE) : k === 2 ? R.bark[hash(a >> 1, zz >> 1, 3) > 0.7 ? 2 : 1] : k === 3 ? PEARL[(a + zz) % 7 ? 3 : 2] : R.plaster[3];
    const front = (f === "left") !== p.mirror;
    const u = a - (front ? x0 : y0);
    const wide = front ? x1 - x0 : y1 - y0;
    const z = zz - z0;
    if (z >= h - 2) return k === 1 ? WHITE : step(TRIM[k], 2, f);
    const q = z % each;
    const n = max(1, floor(wide / 9));
    const s = u % (wide / n) - wide / n / 2 + 0.5;
    const arch = q > each * 0.3 && q < each * 0.8 && hypot(s, max(0, q - each * 0.62) * 0.9) < 2.4;
    if (arch) return abs(s) < 0.6 ? step(TRIM[k], 1, f) : k === 2 ? FIRE[(floor(q) + floor(u / 9)) % 3] : k === 1 || k === 3 ? PAPER_LIT[(floor(u / 9) + floor(z / each)) % 3] : PAPER_LIT[2];
    return wallOf(k, f, u, z, seed);
  });
  return z0 + h;
}

/** What ends a tower or crowns a hall: a spike of ice, a smoking cone, a winding shell or a golden dome. */
function crest(p: Pen, k: Realm, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  if (k === 1) {
    p.turn(x, y, z, z + h, (t) => (r + 1.6) * (1 - t) ** 0.85 + 0.3, ICE, 2.6, (t, f) => (t < 0.34 + hash(round(f * 5), seed, 1) * 0.3 ? (f < 0.4 ? WHITE : R.water[5]) : 0));
    for (let i = 0; i < 5; i++) p.line([x + cos(i * 0.6 - 0.4) * r * 1.2, y + sin(i * 0.6 - 0.4) * r * 1.2, z], [x + cos(i * 0.6 - 0.4) * r * 1.2, y + sin(i * 0.6 - 0.4) * r * 1.2, z - 3 - (i % 2) * 2], WHITE);
  } else if (k === 2) {
    const top = round(h * 0.62);
    p.turn(x, y, z, z + top, (t) => (r + 1.4) * (1 - t * 0.55), COAL, 2.2, (t, f) => (abs(sin(f * 5 + t * 3 + seed)) < 0.12 && t > 0.15 ? FIRE[1] : 0));
    p.turn(x, y, z + top, z + top + 2, () => (r + 1.4) * 0.42, FIRE, 1.4);
  } else if (k === 3) {
    p.turn(x, y, z, z + h, (t) => (r + 1.6) * (1 - t) ** 0.8 * (1 + 0.1 * sin(t * 26)) + 0.4, PEARL, 2.6, (t, f) => {
      const band = (t * 7 + f * 0.5 + 9) % 1;
      return band < 0.18 ? R.water[2] : band < 0.34 ? R.water[4] : 0;
    });
    p.dot(x, y, z + h, WHITE);
  } else {
    p.turn(x, y, z, z + 2, () => r + 1.6, GILT, 2);
    p.turn(x, y, z + 2, z + round(h * 0.7), (t) => (t < 0.35 ? r + sin((t / 0.35) * PI * 0.5) * r * 0.22 : r * 1.22 * sqrt(max(0, 1 - ((t - 0.35) / 0.65) ** 1.6))) + 0.3, GILT, 2.4, (_t, f) => (abs((f * 3 + 9) % 1) < 0.1 ? R.lamp[0] : 0));
    p.turn(x, y, z + round(h * 0.7), z + h, () => 0.7, GILT, 3);
  }
}

function tower(p: Pen, k: Realm, x: number, y: number, z: number, r: number, h: number, seed: number, tip = 1): void {
  p.turn(x, y, z, z + h, (t) => r * (k === 2 ? 1.15 - t * 0.2 : k === 3 ? 1 + sin(t * PI) * 0.12 : 1), k === 2 ? COAL : k === 3 ? PEARL : k === 1 ? ICE : R.plaster, 2.6, (t, f) => {
    const q = t * h;
    if (t > 0.94) return TRIM[k][2];
    if (abs(f + 0.25) < 0.2 && q % 15 > 6 && q % 15 < 11 && h > 10) return k === 2 ? FIRE[1] : PAPER_LIT[2];
    if (k === 1 && floor(q) % 5 === 0) return ICE[1];
    if (k === 2 && abs(sin(f * 4 + q * 0.3 + seed)) < 0.09) return FIRE[1];
    return 0;
  });
  crest(p, k, x, y, z + h, r, round((r * 2.6 + 4) * tip), seed);
}

/** Ground of the plot. In the sky it rests on clouds. */
function floorOf(p: Pen, k: Realm, w: number, d: number, seed: number): void {
  if (k === 4) {
    for (const [x, y, r] of [[w * 0.2, d * 0.2, 0.24], [w * 0.75, d * 0.2, 0.26], [w * 0.2, d * 0.75, 0.26], [w * 0.5, d * 0.5, 0.3]]) p.turn(x, y, 0, 3, () => min(w, d) * r, CLOUD, 2.4);
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9;
      const [x, y] = i % 2 ? [w - 4, d * t] : [w * t, d - 4];
      p.turn(x, y, 0, 5, (q) => 5.4 * sqrt(max(0.1, 1 - (q * 1.2 - 0.35) ** 2)), CLOUD, 2.7);
    }
    p.box(4, 4, 2, w - 5, d - 5, 4, R.plaster, 3, (f, a, z) => (f === "top" ? ((a >> 2) + (z >> 2)) % 2 ? R.plaster[2] : 0 : GOLD));
    return;
  }
  p.box(0, 0, 0, w, d, 2, k === 1 ? R.water : k === 2 ? R.bark : R.sand, k === 1 ? 4 : 2, (f, a, z) => {
    if (f !== "top") return 0;
    const n = hash(a >> 1, z >> 1, seed + 5);
    if (k === 1) return n > 0.86 ? R.water[5] : n > 0.8 ? R.stone[4] : WHITE;
    if (k === 2) return abs(sin(a * 0.31 + seed) * 6 + 9 - (z % 23)) < 0.8 ? FIRE[1] : R.bark[n > 0.75 ? 2 : 1];
    return n > 0.93 ? R.lacquer[3] : n > 0.86 ? R.water[4] : R.sand[n > 0.5 ? 3 : 2];
  });
}

/** What stands in the yard. */
function growth(p: Pen, k: Realm, x: number, y: number, seed: number): void {
  if (k === 1) crystal(p, x, y, 2, 7 + (seed % 3) * 3, 2, GEMS[seed % 2 ? 3 : 0]);
  else if (k === 2) {
    p.turn(x, y, 2, 7 + (seed % 3), (t) => 2.8 * (1 - t * 0.6), COAL, 2.4);
    p.turn(x, y, 7 + (seed % 3), 10 + (seed % 3), (t) => 1.6 * (1 - t) + 0.3, FIRE, 1.4);
  } else if (k === 3) {
    for (let i = 0; i < 5; i++) {
      const [dx, h] = [(i - 2) * 1.5, 7 + ((i * 3 + seed) % 5) * 2];
      for (let z = 0; z < h; z++) p.dot(x + dx + sin(z * 0.6 + i) * 0.9, y - dx * 0.3, 2 + z, seed % 2 ? [R.foliage[3], R.foliage[4]][z & 1] : [ROSE, R.lacquer[2]][z & 1]);
    }
  } else {
    p.turn(x, y, 4, 7, () => 2.4, GILT, 2);
    p.turn(x, y, 7, 14, (t) => 3.4 * sqrt(max(0.05, 1 - (t * 2 - 1) ** 2)), seed % 2 ? R.foliage : R.lacquer, 3);
  }
}

const lights = (w: number, d: number): [number, number, number, number][] => [[w * 0.4, d - 3, 14, 14 + w * 0.16], [w - 4, d * 0.5, 14, 12 + d * 0.14]];

/** Homes, shops and places of work, small to grand. */
export function manor(k: Realm, trade: "home" | "shop" | "work", tier: number, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const z = k === 4 ? 4 : 2;
  const s = v * 7 + tier;
  return draw(`kingdom.${k}.${trade}${tw}${td}`, [tw, td], 150, mirror, lights(w, d), (p, f) => {
    floorOf(p, k, w, d, s);
    const front = d - (trade === "home" ? 6 : 9);
    if (tier === 1 && td === 1) {
      const top = hall(p, k, 4, 2, w - 5, 9, z, 13, s);
      crest(p, k, v % 2 ? 9 : w - 11, 6, top, 5, 13, s);
    } else if (tier === 1) {
      const r = min(w, d) * 0.36;
      if (tw > td) hall(p, k, w * 0.45, 7, w - 5, d - 9, z, 11, s);
      const x = tw > td ? w * 0.34 : w * 0.46;
      p.turn(x, d * 0.45, z, z + 10, () => r, k === 2 ? COAL : k === 3 ? PEARL : k === 1 ? ICE : R.plaster, 2.7, (t, q) => (k === 1 && floor(t * 10) % 4 === 0 ? ICE[1] : k === 2 && abs(sin(q * 5 + t * 2 + s)) < 0.1 ? FIRE[1] : 0));
      crest(p, k, x, d * 0.45, z + 10, r - 1, 16 + (v % 3) * 5, s);
      door(p, x, round(d * 0.45 + r), z, 9, 7);
    } else if (tier === 2) {
      const top = hall(p, k, 5, 6, w - 7, front, z, 16, s);
      crest(p, k, w * (v % 2 ? 0.36 : 0.56), d * 0.42, top, min(w, d) * 0.24, 20, s);
      tower(p, k, v % 2 ? w - 10 : 9, front - 4, z, 5, 22 + (v % 3) * 4, s);
      door(p, w * 0.48, front, z, 10, 8);
    } else if (tier === 3) {
      tower(p, k, 11, 11, z, 7, 44 + (v % 3) * 6, s);
      const top = hall(p, k, 6, 8, w - 6, front, z, 30, s, 2);
      crest(p, k, w * 0.5, d * 0.45, top, min(w, d) * 0.26, 24, s);
      tower(p, k, w - 11, front - 5, z, 6, v % 2 ? 40 : 34, s + 1);
      if (v % 3 === 0) tower(p, k, 10, front - 4, z, 5, 26, s + 2);
      door(p, w * 0.46, front, z, 11, 9);
    } else {
      tower(p, k, 14, 14, z, 9, 62, s);
      tower(p, k, w - 15, 13, z, 8, 54 + (v % 2) * 10, s + 1);
      const top = hall(p, k, 8, 12, w - 8, front, z, 30, s, 2);
      const up = hall(p, k, w * 0.26, 16, w * 0.74, front - 9, top, 18, s);
      crest(p, k, w * 0.5, d * 0.46, up, min(w, d) * 0.2, 32, s);
      tower(p, k, 11, front - 4, z, 7, 38, s + 2);
      tower(p, k, w - 12, front - 4, z, 7, v % 2 ? 44 : 36, s + 3);
      door(p, w * 0.5, front, z, 13, 11);
      for (const x of [w * 0.33, w * 0.67]) pane(p, x, front, z + 21, 3);
    }
    if (trade === "shop") {
      // Awning, wares and a sign that shines.
      const y = td === 1 ? 9 : front;
      const [a, b] = td === 1 ? [4, w - 6] : [8, w * 0.42];
      const hue = [R.lacquer, R.water, R.tile, R.lamp][(v + k) % 4];
      p.field(round(a), round(b), y, y + 6, (_x, q) => z + 12 - (q - y) * 0.6, 2, (x, _y, e) => (e ? hue[0] : (x >> 2) % 2 ? WHITE : hue[2]));
      p.box(round(a) + 1, y + 1, z, round(b) - 1, y + 5, z + 5, R.wood, 2, (q, u, h) => (q === "top" ? [ROSE, GOLD, MANA, WHITE, R.foliage[3]][floor(hash(u >> 1, h >> 1, s) * 5)] : 0));
      p.post(w - 5, d - 4, z, z + 16, TRIM[k], 2);
      p.turn(w - 5, d - 4, z + 16, z + 23, (t) => 3.2 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), [glow(k), glow(k), WHITE], 1);
    } else if (trade === "work") {
      const [x, y] = [w - 8, td === 1 ? 11 : d - 7];
      if (tier > 1) {
        // A furnace, a press or a wheel: something always turns or burns.
        p.turn(x, y - 4, z, z + 12, (t) => 5 - t, TRIM[k], 2, (t, q) => (t > 0.2 && t < 0.6 && abs(q + 0.1) < 0.35 ? glow(k) : 0));
        for (let i = 0; i < 4; i++) p.dot(x + sin(i * 2 + f) * 2, y - 4, z + 14 + ((i * 5 + f * 2) % 14), i % 2 ? glow(k) : WHITE);
      }
      for (let i = 0; i < tier + 1; i++) p.box(5 + i * 7, d - 6, z, 10 + i * 7, d - 2, z + 4 + (i % 2) * 2, i % 2 ? TRIM[k] : R.wood, 2, (q) => (q === "top" ? [glow(k), WHITE][i & 1] : 0));
    } else if (td > 1) for (let i = 0; i < tier; i++) growth(p, k, 6 + i * (w / (tier + 1)), d - 4, s + i);
  }, trade === "work" ? { frames: 4, fps: 5, room: 8 } : { room: 8 });
}

/** Fields: glowing frost, fire peppers, kelp, and cotton from the clouds. */
export function orchard(k: Realm, tier: number, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const z = k === 4 ? 4 : 2;
  return draw(`kingdom.${k}.farm${tw}${td}`, [tw, td], 100, mirror, lights(w, d).slice(0, tier > 1 ? 2 : 0), (p) => {
    floorOf(p, k, w, d, v);
    const soil = [R.tile, R.bark, R.water, R.stone][k - 1];
    const [x0, y0] = tier === 1 ? [5, 5] : [5, round(d * 0.45)];
    const plant = (x: number, y: number, n: number) => {
      const h = 4 + (n % 3);
      if (k === 1) crystal(p, x, y, z + 2, h + 3, 1.6, GEMS[(n + v) % 2 ? 0 : 3]);
      else if (k === 4) p.turn(x, y, z + 1 + h * 0.4, z + 6 + h * 0.4, (t) => 2.8 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), v % 2 ? PEARL : CLOUD, 3);
      else {
        for (let i = 0; i < h + (k === 3 ? 4 : 0); i++) p.dot(x + (k === 3 ? sin(i * 0.7 + n) : 0), y, z + 2 + i, [R.foliage[2], R.foliage[4]][i & 1]);
        p.turn(x, y, z + h + (k === 3 ? 4 : 0), z + h + (k === 3 ? 6 : 3), () => 1.3, k === 2 ? FIRE : [ROSE, MANA, WHITE], 1);
      }
    };
    if (tier > 1) {
      const top = hall(p, k, 6, 5, w * 0.55, d * 0.42, z, 14, v);
      crest(p, k, w * 0.3, d * 0.24, top, d * 0.15, 16, v);
      tower(p, k, w * 0.72, d * 0.24, z, 6, tier > 2 ? 34 : 22, v + 1);
      if (tier > 2) tower(p, k, w * 0.88, d * 0.22, z, 5, 24, v + 2);
    }
    for (let y = y0; y < d - 6; y += 9) {
      p.box(x0, y, z, w - 5, y + 6, z + 2, soil, 2);
      for (let x = x0 + 4; x < w - 6; x += 7) plant(x, y + 3, x + y);
    }
  }, { room: 8 });
}

/** What serves everybody. */
export function court(k: Realm, trade: Exclude<Trade, "home" | "shop" | "work" | "farm">, [tw, td]: [number, number], v: number, mirror: boolean): Sprite {
  const [w, d] = [tw * 16, td * 16];
  const z = k === 4 ? 4 : 2;
  const s = v * 5 + tw;
  const m = w / 2;
  return draw(`kingdom.${k}.${trade}`, [tw, td], 160, mirror, lights(w, d), (p, f) => {
    floorOf(p, k, w, d, s);
    const pulse = f % 2 ? WHITE : glow(k);
    switch (trade) {
      case "watchhouse":
        tower(p, k, m - 2, d * 0.42, z, 8, 26, s);
        door(p, m - 2, round(d * 0.42 + 8), z, 9, 7);
        // An eye that never closes.
        p.turn(m - 2, d - 7, z + 14, z + 21, (t) => 3.6 * sqrt(max(0.1, 1 - (t * 2 - 1) ** 2)), R.plaster, 3, (t, q) => (hypot(q + 0.1, (t - 0.5) * 1.6) < 0.25 ? R.bark[0] : hypot(q + 0.1, (t - 0.5) * 1.6) < 0.5 ? glow(k) : 0));
        return;
      case "firetower":
        tower(p, k, m - 1, d * 0.45, z, 7, 46, s, 0.5);
        // Water that hangs in the air above it.
        p.turn(m - 1, d * 0.45, z + 62, z + 75, (t) => 7 * sqrt(max(0.06, 1 - (t * 2 - 1) ** 2)), R.water, 3.2, (t, q) => (hypot(q + 0.35, t - 0.72) < 0.2 ? WHITE : 0));
        return;
      case "bell":
        for (const [x, y] of [[7, 7], [w - 9, 7], [7, d - 9], [w - 9, d - 9]]) p.turn(x, y, z, z + 34, () => 2.2, k === 2 ? COAL : k === 3 ? PEARL : k === 1 ? ICE : R.plaster, 2.6);
        p.turn(m - 1, m - 1, z + 14, z + 29, (t) => (t < 0.15 ? 6.6 : 5.6 - t * 3), GILT, 2.6);
        p.box(4, 4, z + 34, w - 6, d - 6, z + 37, TRIM[k], 2);
        crest(p, k, m - 1, m - 1, z + 37, 9, 24, s);
        return;
      case "windmill": {
        tower(p, k, m - 2, d * 0.4, z, 9, 40, s);
        const [cx, cy, cz] = [round(m - 2), round(d * 0.4 + 11), z + 36];
        p.iso.planeY(cy, round(cx - 22), round(cx + 23), cz - 22, cz + 23, (x, q) => {
          const [a, b] = [x - cx, q - cz];
          const r = hypot(a, b);
          if (r > 22 || r < 2) return r < 2 ? GOLD : 0;
          const t = (((Math.atan2(b, a) + r * 0.03 - (f / 4) * (PI / 3)) / (PI / 3)) % 1 + 1) % 1;
          return t > 0.36 ? 0 : t < 0.07 ? TRIM[k][1] : r > 19 ? glow(k) : k === 1 ? ICE[3] : k === 2 ? R.lacquer[2] : k === 3 ? PEARL[3] : WHITE;
        });
        door(p, m - 2, round(d * 0.4 + 9), z, 9, 7);
        growth(p, k, w - 8, d - 7, s);
        return;
      }
      case "bathhouse": {
        const top = hall(p, k, 5, 4, w - 5, d * 0.42, z, 14, s);
        crest(p, k, m, d * 0.24, top, d * 0.17, 16, s);
        const [cx, cy] = [m, d * 0.7];
        const [rx, ry] = [w * 0.4, d * 0.23];
        p.field(3, w - 3, round(cy - ry - 2), round(cy + ry + 2), (x, y) => {
          const r = hypot((x - cx) / rx, (y - cy) / ry);
          return r > 1.14 ? NaN : r > 0.94 ? z + 3 : z + 1;
        }, 3, (x, y, e) => {
          const r = hypot((x - cx) / rx, (y - cy) / ry);
          return r > 0.94 ? (e ? TRIM[k][1] : TRIM[k][3]) : k === 2 ? FIRE[(x + y + f) % 7 ? 1 : 2] : (x * 3 + y * 2 + f * 3) % 13 === 0 ? WHITE : R.water[4];
        });
        for (let i = 0; i < 5; i++) p.dot(cx - 14 + i * 7, cy, z + 6 + ((i * 4 + f * 3) % 16), WHITE);
        return;
      }
      case "station": {
        const top = hall(p, k, 5, 4, w - 5, d * 0.42, z, 17, s);
        crest(p, k, 14, d * 0.24, top, 8, 18, s);
        crest(p, k, w - 14, d * 0.24, top, 8, 18, s + 1);
        // A gondola under a balloon waits at the platform.
        p.box(3, d - 20, z, w - 3, d - 3, z + 3, TRIM[k], 3);
        const up = (f === 1 || f === 2 ? 1 : 0) + z + 5;
        p.box(m - 9, d - 15, up, m + 9, d - 7, up + 6, R.wood, 2, (q, _a, h) => (q !== "top" && h === up + 5 ? GOLD : 0));
        for (const x of [m - 7, m + 7]) p.line([x, d - 11, up + 6], [m, d - 11, up + 16], R.bark[1]);
        p.turn(m, d - 11, up + 13, up + 32, (t) => 9.5 * sqrt(max(0.05, 1 - (t * 1.7 - 0.95) ** 2)), [R.lacquer, R.water, R.tile, R.lamp][(k + v) % 4], 2.4, (_t, q) => (floor(q * 3 + 6) % 2 ? WHITE : 0));
        return;
      }
      default: {
        const big = tw > 4;
        const front = d - 12;
        if (big) {
          tower(p, k, 12, 12, z, 8, 50, s);
          tower(p, k, w - 13, 12, z, 8, 50, s + 1);
        }
        const top = hall(p, k, 6, 7, w - 6, front, z, big ? 30 : 18, s, big ? 2 : 1);
        const hub = trade === "theatre" ? 0.36 : 0.26;
        crest(p, k, m, d * 0.4, top, min(w, d) * hub, big ? 34 : 24, s);
        // The porch, with the mark of the house over it.
        for (const x of [m - 11, m - 4, m + 3, m + 10]) p.turn(x, front + 5, z, z + 14, () => 1.6, k === 2 ? COAL : R.plaster, 3);
        p.box(round(m - 14), front, z + 14, round(m + 14), front + 8, z + 17, TRIM[k], 2);
        const [x, y, q] = [m, front + 6, z + 24];
        if (trade === "school" || trade === "academy") {
          // An open book that floats.
          for (const e of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) p.dot(x + e * (i + 1), y, q + j + i * 0.35 + (f % 2), j === 0 || i === 8 ? R.lacquer[2] : j % 2 && i > 1 && i < 7 ? R.stone[2] : WHITE);
        } else if (trade === "clinic" || trade === "hospital") {
          for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (abs(i) < 2 || abs(j) < 2) p.dot(x + i, y, q + 4 + j, abs(i) + abs(j) > 4 ? pulse : WHITE);
        } else if (trade === "magistrate") {
          p.post(x, y, q - 6, q + 9, GILT, 2);
          for (const e of [-1, 1]) {
            p.line([x, y, q + 8], [x + e * 9, y, q + 6 + e * (f % 2)], GOLD);
            p.turn(x + e * 9, y, q - 1 + e * (f % 2), q + 1 + e * (f % 2), () => 3.4, GILT, 2.4);
            p.line([x + e * 9, y, q + 6], [x + e * 9 - 2, y, q + 1], R.lamp[0]);
            p.line([x + e * 9, y, q + 6], [x + e * 9 + 2, y, q + 1], R.lamp[0]);
          }
        } else {
          // Curtain of a stage.
          p.cloth(front + 8, round(m - 18), round(m + 18), z + 3, z + 26, (u, h) => (h > 20 ? (u % 6 < 3 ? GOLD : R.lacquer[2]) : u < 7 + h * 0.3 || u > 29 - h * 0.3 ? R.lacquer[u % 4 ? 2 : 1] : h < 3 ? R.wood[2] : (u * 7 + h * 3 + f) % 29 === 0 ? pulse : R.tile[1]));
        }
        growth(p, k, 6, d - 5, s);
        growth(p, k, w - 8, d - 5, s + 1);
      }
    }
  }, { frames: 4, fps: 4, room: 8 });
}
