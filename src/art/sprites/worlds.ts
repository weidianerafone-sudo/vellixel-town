import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import * as dp from "./depths";
import { orb } from "./glade";
import * as hv from "./heavens";
import { CLOTHS, lamp, ROOFS, roof, storey, step, tree, WALLS, type Ramp } from "./homes";
import { cap, crystal, GEMS, GOLD, leafRamp, MANA, ROSE, trunk } from "./moon";

/**
 * Building parts in the dress of all four worlds, for whatever every world has:
 * 1 Japan, 2 the magic world, 3 the land above the clouds, 4 the floor of the sea.
 */
export type World = 1 | 2 | 3 | 4;
export type Make = (variant: number, mirror: boolean) => Sprite;
export const WORLDS = [1, 2, 3, 4] as const;

const { sin, cos, PI, hypot, abs, floor, round, min } = Math;
export const WHITE = R.plaster[3];
/** Variants above the clouds and below the sea walk through the provinces and districts. */
export const part = (v: number) => ((v % 4) + 1) as 1 | 2 | 3 | 4;

/** Cloth and paint of a world. */
export const HUES: Record<World, Ramp[]> = {
  1: [R.lacquer, R.tile, R.foliage, R.lamp],
  2: [R.tile, R.sakura, R.water, R.maple],
  3: [R.sakura, hv.GILT, R.water, R.tile],
  4: [dp.CORAL, R.water, hv.GILT, R.foliage],
};
export const hue = (w: World, v: number) => HUES[w][v % 4];
/** Posts and rails. */
export const WOOD: Record<World, Ramp> = { 1: R.wood, 2: R.bark, 3: R.plaster, 4: dp.STEEL };
/** Light of a world. */
export const GLOW: Record<World, number> = { 1: FIRE[1], 2: MANA, 3: GOLD, 4: ROSE };

/** Ground plate over a plot. Returns the height of its top. */
export function ground(p: Pen, w: World, W: number, D: number, v: number, soil?: Ramp): number {
  if (w === 3) {
    hv.bank(p, part(v), W, D, v);
    return 5;
  }
  if (w === 4) {
    dp.plate(p, part(v), W, D, v);
    return 4;
  }
  const r = soil ?? (w === 1 ? R.sand : R.foliage);
  p.box(1, 1, 0, W - 1, D - 1, 2, w === 1 ? R.stone : R.bark, 2, (f, a, z) => {
    if (f !== "top") return a % 6 === 0 ? (w === 1 ? R.stone[1] : MANA) : 0;
    const n = hash(a >> 1, z >> 1, v + 41);
    if (a < 3 || z < 3 || a > W - 4 || z > D - 4) return w === 1 ? R.stone[3] : R.bark[2];
    return w === 1 ? (soil ? r[n > 0.75 ? 3 : 2] : n > 0.8 ? R.sand[2] : (a % 8 === 0) !== (z % 8 === 0) ? R.sand[1] : R.sand[3]) : n > 0.93 ? [MANA, ROSE, GOLD][floor(n * 300) % 3] : r[n > 0.6 ? 3 : 2];
  });
  return 2;
}

/** A house in the manner of its world. Returns the height of its walls. */
export function house(p: Pen, w: World, v: number, x0: number, y0: number, x1: number, y1: number, z: number, h: number, f = 0, front = "", rise = 0): number {
  const [W, D] = [x1 - x0, y1 - y0];
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const up = rise || round(min(W, D) * 0.5);
  if (w === 1) {
    const n = Math.max(2, round(W / 9));
    const kind = WALLS[(v * 2) % 7];
    storey(p, x0, y0, x1, y1, z, h, kind, front || "wd" + "sw".repeat(4).slice(0, n - 2), "w".repeat(Math.max(1, round(D / 11))), v % 2 ? R.lacquer : R.bark, v);
    roof(p, W >= D ? (v % 3 === 1 ? "fine" : "along") : "hip", x0, y0, x1, y1, z + h, up, ROOFS[(v * 5 + 1) % 6], kind, 3);
  } else if (w === 2) {
    // Crooked timber under the cap of a mushroom, or a steep roof with a crystal.
    storey(p, x0, y0, x1, y1, z, h, (["ochre", "log", "grey", "red"] as const)[v % 4], front || "wgdgw".slice(0, Math.max(2, round(W / 9))), "g".repeat(Math.max(1, round(D / 11))), R.bark, v);
    if (v % 2) {
      const r = hypot(W, D) * 0.46;
      p.field(floor(cx - W / 2 - 5), round(cx + W / 2 + 5), floor(cy - D / 2 - 5), round(cy + D / 2 + 5), (x, y) => {
        const e = hypot((x - cx) / (W / 2 + 5), (y - cy) / (D / 2 + 5));
        return e > 1 ? NaN : z + h - 2 + (1 - e * e) ** 0.6 * up * 1.25;
      }, 3, (x, y, d) => {
        const c = hue(2, v >> 1);
        const [a, b] = [floor(x / 7 + 40), floor(y / 7 + 40)];
        return d ? c[1] : hypot(x / 7 + 40 - a - 0.5, y / 7 + 40 - b - 0.5) < 0.27 + hash(a, b, v) * 0.12 && hash(a, b, v + 1) > 0.45 ? WHITE : x - cx < -r * 0.2 && y - cy < 2 ? c[3] : c[2];
      });
      p.cast(x0, y0, z + h, x1, y1, z + h + up * 0.8);
    } else {
      roof(p, W >= D ? "along" : "across", x0, y0, x1, y1, z + h, round(up * 1.4), (["ink", "copper", "slate"] as const)[(v >> 1) % 3], "log", 4);
      crystal(p, cx, cy, z + h + round(up * 1.1), 9, 2.4, GEMS[(v >> 1) % GEMS.length]);
    }
  } else if (w === 3) {
    const k = part(v);
    hv.walls(p, k, x0, y0, x1, y1, z, h);
    hv.crown(p, k, cx, cy, z + h, min(W, D) * 0.34, up * 1.7, v, f);
  } else {
    const k = part(v);
    dp.hull(p, k, x0, y0, x1, y1, z, h);
    dp.crown(p, k, cx, cy, z + h, min(W, D) * 0.4, up * 1.4, v, f);
  }
  return z + h;
}

/** Slender tower, for gates and lookouts. */
export function tower(p: Pen, w: World, v: number, x: number, y: number, z: number, r: number, h: number, f = 0): number {
  if (w === 3) hv.crown(p, part(v), x, y, hv.drum(p, part(v), x, y, z, r, h), r, r * 2.4 + 5, v, f);
  else if (w === 4) dp.crown(p, part(v), x, y, dp.drum(p, part(v), x, y, z, r, h), r, r * 2.4 + 5, v, f);
  else if (w === 2) {
    p.turn(x, y, z, z + h, (t) => r * (1.1 - t * 0.2), v % 2 ? R.plaster : R.stone, 2.4, (t, q) => (floor(t * h) % 5 === 0 ? R.stone[1] : abs(t - 0.6) < 0.12 && abs(q) < 0.25 ? PAPER_LIT[2] : 0));
    cap(p, x, y, z + h - 1, r * 1.8, r * 1.9, hue(2, v), v);
  } else {
    p.box(round(x - r), round(y - r), z, round(x + r), round(y + r), z + h, v % 2 ? R.lacquer : R.wood, 2, (q, a, b) => (q !== "top" && (b - z) % 8 === 7 ? R.bark[1] : q !== "top" && b > z + h - 9 && b < z + h - 3 && a % 3 ? PAPER_LIT[1] : 0));
    p.hip(x, y, r + 3, r + 3, z + h, r + 3, ROOFS[v % 6]);
  }
  return z + h;
}

/** Striped cloth on four posts. */
export function canopy(p: Pen, w: World, v: number, x0: number, y0: number, x1: number, y1: number, z: number, h: number): void {
  const c = hue(w, v);
  for (const x of [x0 + 1, x1 - 2]) p.post(x, y0 + 1, z, z + h, WOOD[w], 2);
  drape(p, c, x0, y0, x1, y1, z + h, w);
  for (const x of [x0 + 1, x1 - 2]) p.post(x, y1 - 1, z, z + h - round((y1 - y0) * 0.35), WOOD[w], 2);
}
/** Only the cloth of it, higher at the back. */
export function drape(p: Pen, c: Ramp, x0: number, y0: number, x1: number, y1: number, z: number, w: World = 1): void {
  const bow = w > 1;
  p.cast(x0, y0, z - 4, x1, y1, z);
  p.field(x0 - 1, x1 + 1, y0 - 1, y1 + 2, (x, y) => z - (y - y0) * 0.35 + (bow ? sin(((x - x0) / (x1 - x0)) * PI) * 3 : 0), 2, (x, y, d) => (d ? c[1] : (x - x0 + 80) % 8 < 4 ? c[y > y1 - 1 ? 1 : 2] : R.plaster[y > y1 - 1 ? 2 : 3]));
}

export function light(p: Pen, w: World, x: number, y: number, z: number, v = 0): void {
  if (w === 1) lamp(p, x, y, z, v % 2 === 0);
  else if (w === 2) orb(p, x, y, z + 1, 2.4, [MANA, [MANA, ROSE, GOLD][v % 3], WHITE], 1.2);
  else if (w === 3) orb(p, x, y, z + 1, 2.4, [GOLD, GOLD, WHITE], 1.2);
  else orb(p, x, y, z + 1, 2.6, [[ROSE, MANA, GOLD][v % 3], [ROSE, MANA, GOLD][v % 3], WHITE], 1.2);
}

export function plant(p: Pen, w: World, x: number, y: number, v: number, z = 2, f = 0): void {
  if (w === 1) tree(p, x, y, v, z);
  else if (w === 2) {
    if (v % 2) cap(p, x, y, z + 7, 6, 7, hue(2, v >> 1), v);
    else {
      trunk(p, x, y, z, z + 10, 1.8);
      orb(p, x, y, z + 8, 6, leafRamp(v), 2.6);
    }
  } else if (w === 3) {
    p.turn(x, y, z, z + 8, () => 1.4, R.wood, 2);
    hv.puff(p, part(v), x, y, z + 6, 5.4);
  } else if (v % 2) dp.coral(p, x, y, z, 14, [dp.CORAL, R.sakura, hv.GILT][v % 3], v);
  else dp.kelp(p, x, y, z, 20, f, v);
}

/** Fence along one side of a plot. */
export function rail(p: Pen, w: World, v: number, axis: "x" | "y", at: number, from: number, to: number, z: number, h = 9): void {
  const put = (a: number, z0: number, z1: number, r: Ramp, s: number) => (axis === "x" ? p.box(a, at, z0, a + 2, at + 2, z1, r, s) : p.box(at, a, z0, at + 2, a + 2, z1, r, s));
  const bar = (q: number, r: Ramp, s: number) => (axis === "x" ? p.box(from, at, q, to, at + 1, q + 1, r, s) : p.box(at, from, q, at + 1, to, q + 1, r, s));
  const r = w === 1 ? (v % 2 ? R.plaster : R.wood) : w === 2 ? R.bark : w === 3 ? (v % 2 ? hv.GILT : R.plaster) : dp.STEEL;
  for (const q of [0.4, 0.8]) bar(z + round(h * q), r, 2);
  if (w === 4) for (let q = 1; q < h; q += 2) bar(z + q, hv.GILT.slice(0, 2), 1);
  const n = Math.max(2, round((to - from) / (w === 1 ? 7 : 9)));
  for (let i = 0; i <= n; i++) {
    const a = round(from + ((to - from - 2) * i) / n);
    put(a, z, z + h + (i % 2 ? 0 : 1), r, 2);
    if (w === 2 && i % 2 === 0) p.dot(axis === "x" ? a + 1 : at + 1, axis === "x" ? at + 1 : a + 1, z + h + 2, MANA);
    if (w === 3 && i % 2 === 0) p.dot(axis === "x" ? a + 1 : at + 1, axis === "x" ? at + 1 : a + 1, z + h + 2, GOLD);
  }
}

/** Fences around a plot; the near sides leave a way in. */
export const backRails = (p: Pen, w: World, v: number, W: number, D: number, z: number, h = 9) => {
  rail(p, w, v, "x", 2, 2, W - 2, z, h);
  rail(p, w, v, "y", 2, 2, D - 2, z, h);
};
export const nearRails = (p: Pen, w: World, v: number, W: number, D: number, z: number, h = 9, gap = 10) => {
  rail(p, w, v, "y", W - 4, 2, D - 2, z, h);
  rail(p, w, v, "x", D - 4, 2, round(W / 2 - gap / 2), z, h);
  rail(p, w, v, "x", D - 4, round(W / 2 + gap / 2), W - 2, z, h);
};

const kept = new Map<string, Sprite>();
/** Puts a picture of someone or something that has a sprite of its own into a larger scene. `back` turns it round. */
export function guest(p: Pen, make: Make, name: string, v: number, x: number, y: number, z: number, f: number, back = false): void {
  const key = `${name}.${v}.${back !== p.mirror}`;
  let s = kept.get(key);
  if (!s) kept.set(key, (s = make(v, back !== p.mirror)));
  const c = s.frames[f % (s.idle ?? s.frames.length)];
  const [sx, sy] = p.at(x, y, z);
  for (let j = -c.oy; j < c.h - c.oy; j++) for (let i = -c.ox; i < c.w - c.ox; i++) {
    const q = c.get(i, j);
    if (q) p.c.set(sx + i, sy + j, q);
  }
}

/** Water inside a rim. `inside` tells how deep a point lies within the pool, below 0 outside. */
export function pool(p: Pen, w: World, v: number, x0: number, y0: number, x1: number, y1: number, z: number, f: number, inside: (x: number, y: number) => number): void {
  const [rim, lit] = w === 1 ? [R.stone, R.plaster] : w === 2 ? [R.bark, R.stone] : w === 3 ? [hv.GILT, R.plaster] : [dp.STEEL, dp.PEARL];
  const wet = w === 2 && v % 2 ? [R.tile[2], R.tile[3], R.tile[4]] : w === 4 && v % 2 ? [R.foliage[2], R.foliage[3], R.water[5]] : [R.water[3], R.water[4], R.water[5]];
  p.field(x0, x1, y0, y1, (x, y) => (inside(x, y) < 0 ? NaN : inside(x, y) < 2 ? z + 2 : z), 2, (x, y, d) => {
    if (inside(x, y) < 2) return d ? rim[2] : (floor(x / 3) + floor(y / 3)) % 2 ? lit[3] : lit[2];
    const t = sin(x * 0.5 + y * 0.22 + f * 1.57) + sin(y * 0.43 - x * 0.17 - f * 1.57);
    return t > 1.35 ? WHITE : t > 0.5 ? wet[2] : inside(x, y) > 7 ? wet[0] : wet[1];
  });
}
export const oval = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => (1 - hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry)) * min(rx, ry);
export const block = (x0: number, y0: number, x1: number, y1: number) => (x: number, y: number) => min(x - x0, y - y0, x1 - 1 - x, y1 - 1 - y);

/** A picture made of letters that faces the viewer, like a signboard. x is its middle and z its foot. */
export function board(p: Pen, art: readonly string[], ink: Record<string, number>, x: number, y: number, z: number): void {
  const [sx, sy] = p.at(x, y, z);
  const wide = art[0].length >> 1;
  art.forEach((l, j) => [...l].forEach((c, i) => ink[c] && p.c.set(sx + i - wide, sy - art.length + j, ink[c])));
}
export const INK: Record<string, number> = {
  w: WHITE, W: R.plaster[2], k: R.bark[0], K: R.bark[1], r: R.lacquer[2], R: R.lacquer[1], p: R.sakura[4], P: R.lacquer[3], o: FIRE[1], O: R.lamp[0], y: GOLD, Y: R.lamp[2], g: R.foliage[3], G: R.foliage[1], l: R.crop[3], b: R.water[3], B: R.water[1], c: R.water[5],
  n: R.wood[2], N: R.wood[0], t: R.sand[3], T: R.sand[1], s: R.stone[3], S: R.stone[1], m: MANA, v: R.tile[3], V: R.tile[1], e: ROSE,
};

/** String of flags or lights between two points. */
export function garland(p: Pen, a: [number, number, number], b: [number, number, number], sag: number, w: World, v: number, lit = false): void {
  const n = round(hypot(a[0] - b[0], a[1] - b[1]));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [x, y, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sin(t * PI) * sag];
    p.dot(x, y, z, R.bark[1]);
    if (i % (lit ? 8 : 4) !== 2) continue;
    if (lit) light(p, w, x, y, z - (w === 1 ? 8 : 5), i >> 3);
    else for (const q of [1, 2, 3]) for (let e = 0; e < 4 - q; e++) p.dot(x + e / 2, y - e / 2, z - q, hue(w, (i >> 2) + v)[2]);
  }
}

/** Lamps of a plot, for its halo at night. */
export const glows = (W: number, D: number): [number, number, number, number][] => [[W * 0.4, D - 3, 14, 14 + W * 0.18], [W - 4, D * 0.5, 14, 12 + D * 0.16]];
export { CLOTHS, step, ROSE, MANA, GOLD, cos };
