import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { R } from "../palette";
import type { Pen } from "../piece";
import { masonry } from "./buildings";
import { coldfire, orb, SHINE, sparks, WHITE } from "./glade";
import { draw, shrub } from "./homes";
import { crystal, GEMS, GOLD, MANA, runes } from "./moon";

/** Monuments that the main story gives, one for each chapter. */

const { sin, cos, PI, hypot, abs, sqrt, max, min, round, floor } = Math;
type Lamps = [number, number, number, number][];
const built = (key: string, size: [number, number], height: number, lamps: Lamps, fn: (p: Pen, v: number, f: number) => void, more: { frames?: number; fps?: number; room?: number } = {}) =>
  (v: number, mirror: boolean): Sprite => draw(key, size, height, mirror, lamps, (p, f) => fn(p, v, f), more);
const plinth = (p: Pen, n: number, z: number, ramp = R.stone) => {
  p.box(1, 1, 0, n - 1, n - 1, 3, ramp, 2, masonry());
  p.box(4, 4, 3, n - 4, n - 4, z, ramp, 3, masonry(6));
};

/** Bent branch with a lamp in the shape of a drop. */
export const elflight = built("building.elflight", [2, 2], 78, [[22, 10, 32, 52]], (p, v, f) => {
  p.turn(16, 16, 0, 3, () => 13, R.foliage, 2.6, (t, a) => (hash(round(a * 9), round(t * 3), v) > 0.8 ? SHINE[v % 3][1] : 0));
  // It grows on the left, bends over, and carries its light on the right.
  const way = (i: number): [number, number, number] => {
    const a = (max(0, i - 26) / 26) * PI * 0.92;
    return [9 + (1 - cos(a)) * 7, 23 - (1 - cos(a)) * 7, 3 + min(i, 26) * 1.5 + sin(a) * 13];
  };
  for (let i = 0; i <= 52; i++) {
    const [x, y, z] = way(i);
    p.turn(x, y, round(z), round(z) + 4, () => 3 - i * 0.034, R.plaster, 2.5, () => (i % 11 === 0 ? GOLD : 0));
  }
  const up = 26 + [0, 1, 1, 0][f];
  const s = SHINE[v % 3];
  const [x1, y1, z1] = way(52);
  p.line([x1, y1, z1], [x1, y1, up + 10], GOLD);
  p.turn(x1, y1, up, up + 13, (t) => 5.6 * sqrt(max(0.05, 1 - (t * 1.6 - 0.6) ** 2)), s, 1.4);
  sparks(p, x1, y1, 9, 16, 28, 9, f, s as number[]);
  for (const [i, [x, y]] of [[6, 14], [27, 22], [20, 27]].entries()) crystal(p, x, y, 2, 7 + i, 1.7, GEMS[(v + i) % 3]);
}, { frames: 4, fps: 3 });

export const konstatue = built("building.konstatue", [2, 2], 72, [], (p, v) => {
  plinth(p, 32, 14);
  p.box(9, 27, 5, 23, 28, 12, R.lamp, 1, (q, a, z) => (q !== "top" && (a + z) % 4 === 0 ? R.bark[1] : 0));
  const fur = [R.lamp, R.plaster, R.wood][v % 3];
  // Tail that stands up behind, body, forelegs, and a head with pointed ears.
  for (let i = 0; i < 22; i++) orb(p, 10 - sin(i * 0.16) * 3, 10 - sin(i * 0.16) * 3, 14 + i, 2.4 + sin((i / 22) * PI) * 2.6, i > 16 ? R.plaster : fur, 1.6);
  p.turn(15, 15, 14, 34, (t) => 7.4 - t * 3.4, fur, 1.7);
  for (const [x, y] of [[21, 16], [16, 21]]) p.turn(x, y, 14, 27, (t) => 2.4 - t * 0.6, fur, 1.8, (t) => (t < 0.15 ? R.plaster[3] : 0));
  p.turn(17, 17, 27, 31, () => 4.8, R.lacquer, 2.2);
  orb(p, 17.5, 17.5, 31, 5.8, fur, 1.8);
  orb(p, 21.5, 21.5, 31, 2.6, R.plaster, 2.8);
  for (const [x, y] of [[21, 13], [13, 21]]) p.turn(x, y, 39, 48, (t) => 2.9 * (1 - t) + 0.4, fur, 1.7);
  const [x, y] = p.at(20, 20, 37);
  for (const d of [-4, 3]) (p.c.set(x + d, y, R.bark[0]), p.c.set(x + d, y + 1, R.bark[0]));
  p.c.set(x, y + 4, R.bark[0]);
  p.c.set(x - 1, y + 4, R.bark[0]);
  for (const [a, b] of [[27, 5], [5, 27]]) shrub(p, a, b, 3.4, R.foliage, 3);
}, { room: 10 });

/** Slab under a small roof, with a picture for every chapter. */
export const storystone = built("building.storystone", [2, 1], 62, [[8, 14, 10, 20], [24, 14, 10, 20]], (p, v) => {
  p.box(0, 0, 0, 32, 16, 4, R.stone, 2, masonry());
  for (const x of [4, 28]) p.post(x, 8, 4, 38, R.lacquer, 2);
  p.box(6, 6, 4, 26, 11, 31, R.stone, 3);
  p.iso.planeY(11, 7, 26, 6, 30, (x, z) => {
    const [a, b] = [(x - 7) % 6, (z - 6) % 8];
    if (a === 5 || b === 7) return R.stone[1];
    const k = floor((x - 7) / 6) + floor((z - 6) / 8) * 3 + v;
    return hash(a > 2 ? 4 - a : a, b, k * 7) > 0.52 ? [GOLD, MANA, R.lacquer[2]][k % 3] : R.stone[2];
  });
  p.hipped(-2, 34, 1, 16, 37, 14, (["ink", "copper", "red"] as const)[v % 3]);
  for (const x of [3, 29]) shrub(p, x, 14, 2.4, R.foliage, 4);
}, { room: 8 });

export const elfharp = built("building.elfharp", [2, 2], 80, [[18, 18, 30, 44]], (p, v, f) => {
  plinth(p, 32, 8, R.plaster);
  const wood = [R.lamp, R.plaster, R.wood][v % 3];
  // The pillar on the left, the neck above it, and the body that leans.
  const foot = [8, 24], top = 58;
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const [x, y] = [foot[0] + 3 + t * 13, foot[1] - 3 - t * 13];
    p.line([x, y, 12 + t * 26], [x, y, top - 4 - sin(t * PI) * 5 - t * 6], (i + f) % 4 ? WHITE : SHINE[v % 3][1]);
  }
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    p.turn(foot[0] + t * 18, foot[1] - t * 18, 8 + t * 32, 13 + t * 34, () => 2.6 - t * 0.6, wood, 1.6);
    p.turn(foot[0] + t * 18, foot[1] - t * 18, top - sin(t * PI) * 6 - t * 10, top + 4 - sin(t * PI) * 6 - t * 10, () => 1.9, wood, 1.8);
  }
  p.turn(foot[0], foot[1], 8, top + 3, () => 1.9, wood, 1.6, (t) => (floor(t * 12) % 4 === 0 ? SHINE[v % 3][1] : 0));
  orb(p, foot[0], foot[1], top + 2, 3.2, SHINE[v % 3], 1.3);
  sparks(p, 17, 17, 12, 14, 40, 10, f, SHINE[v % 3] as number[]);
}, { frames: 4, fps: 4, room: 8 });

export const runeanvil = built("building.runeanvil", [2, 2], 58, [[16, 16, 24, 40]], (p, v, f) => {
  plinth(p, 32, 7);
  p.box(9, 10, 7, 23, 22, 12, R.tile, 2);
  p.box(12, 12, 12, 20, 20, 20, R.tile, 1, runes(6, v, [GOLD, MANA, R.sakura[2]][v % 3]));
  p.box(5, 9, 20, 26, 23, 28, R.tile, 3, (q, a, z) => runes(9, v, [GOLD, MANA, R.sakura[2]][v % 3])(q, a, z));
  for (let i = 0; i < 6; i++) p.box(26 + i, 11 + i, 23 + (i >> 1), 27 + i, 21 - i, 28, R.tile, 3);
  // A blade that still glows, and the hammer that made it.
  p.iso.top(28, 6, 24, 14, 17, (x) => ((x + f) % 5 === 0 ? WHITE : GOLD));
  p.line([14, 19, 29], [22, 27, 34], R.wood[2]);
  p.line([14, 20, 29], [22, 28, 34], R.wood[3]);
  p.box(9, 15, 28, 16, 21, 34, R.stone, 3);
  sparks(p, 16, 15, 7, 29, 18, 7, f, [GOLD, WHITE]);
}, { frames: 4, fps: 5 });

/** Tall stone with a helmet and swords, for those who went into the rift. */
export const heroes = built("building.heroes", [2, 2], 82, [[6, 26, 12, 26], [26, 6, 12, 26]], (p, v, f) => {
  plinth(p, 32, 8);
  for (const [a, b] of [[8, 24], [24, 8]]) {
    p.box(a - 2, b, 8, a + 1, b + 1, 36, R.tile, 4, (q, x) => (q !== "top" && x === a - 1 ? R.tile[2] : 0));
    p.box(a - 4, b, 34, a + 4, b + 1, 36, R.lamp, 1);
    p.box(a - 1, b, 36, a + 1, b + 1, 43, R.lacquer, 2);
    orb(p, a, b, 43, 1.6, R.lamp, 1.4);
  }
  p.turn(16, 16, 8, 50, (t) => 7.4 - t * 2, R.stone, 2.8, (t, a) => (abs(a + 0.15) < 0.24 && t > 0.2 && t < 0.86 ? (hash(round(a * 14), round(t * 42) >> 1, v) > 0.45 ? GOLD : R.stone[1]) : 0));
  p.turn(16, 16, 50, 53, () => 7, R.tile, 2.4);
  p.turn(16, 16, 53, 60, (t) => 6 * sqrt(1 - t * t * 0.9), [R.tile, R.lacquer, R.water][v % 3], 2.6);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) p.turn(16 + s * (3.4 + min(i, 4) * 0.5), 16 - s * (3.4 + min(i, 4) * 0.5), 55 + i, 57 + i, () => 1.9 - i * 0.2, R.plaster, 2.6);
  for (const [x, y] of [[6, 26], [26, 6]]) (p.turn(x, y, 3, 10, (t) => 1.6 + t * 1.4, R.tile, 2), coldfire(p, x, y, 9, f, 0.7, SHINE[2]));
  for (let i = 0; i < 7; i++) p.dot(12 + i * 1.6, 27, 9 + (i % 2), [R.sakura[2], R.lacquer[2], WHITE][(i + v) % 3]);
}, { frames: 4, fps: 6 });

export const manaprism = built("building.manaprism", [2, 2], 86, [[16, 16, 42, 60]], (p, v, f) => {
  plinth(p, 32, 7);
  p.iso.top(7, 6, 26, 6, 26, (x, y) => (abs(hypot(x - 16, y - 16) - 8) < 0.9 ? SHINE[v % 3][1] : 0));
  for (const [x, y] of [[7, 7], [25, 7], [7, 25], [25, 25]]) p.turn(x, y, 7, 18, (t) => 2.2 * (1 - t) + 0.5, R.lamp, 1.2);
  const up = 22 + [0, 1, 2, 1][f];
  const gem = GEMS[v % 3];
  // Two points, one up and one down.
  for (let i = 0; i < 12; i++) p.turn(16, 16, up + i, up + i + 1, () => 0.7 + i * 0.55, gem, 1.6 + (i % 5 === 0 ? 1 : 0));
  crystal(p, 16, 16, up + 12, 30, 6.8, gem);
  // The light that it splits.
  const rays = [R.lacquer[3], GOLD, R.foliage[4] ?? R.foliage[3], MANA, R.sakura[2]];
  rays.forEach((slot, i) => {
    const a = i * 1.256 + f * 0.314;
    for (let k = 0; k < 3; k++) orb(p, 16 + cos(a - k * 0.16) * 12, 16 + sin(a - k * 0.16) * 12, up + 14 + sin(a * 2) * 4, 1.5 - k * 0.4, [slot, slot, k ? slot : WHITE], 1.2);
  });
}, { frames: 4, fps: 3 });

/** Bronze bell between a red post of this world and a white one of the other. */
export const worldbell = built("building.worldbell", [3, 2], 86, [[24, 16, 34, 44], [6, 28, 12, 22], [42, 28, 12, 22]], (p, v, f) => {
  p.box(1, 1, 0, 47, 31, 3, R.stone, 2, masonry());
  p.box(5, 4, 3, 43, 28, 7, R.stone, 3, masonry(6));
  p.turn(8, 16, 7, 50, (t) => 2.8 - t * 0.6, R.lacquer, 2.4, (t) => (t < 0.08 || t > 0.92 ? R.bark[1] : 0));
  const swing = [0, 1, 0, -1][f];
  p.line([24, 16, 50], [24, 16, 42], R.bark[1]);
  p.turn(24 + swing, 16 - swing, 18, 40, (t) => 9 * (t < 0.12 ? 1.06 : sqrt(max(0.1, 1 - ((t - 0.1) * 0.93) ** 3))), [R.lamp, R.wood, R.tile][v % 3], 1.5, (t, a) => (abs(t - 0.3) < 0.04 || abs(t - 0.72) < 0.04 ? R.bark[1] : t > 0.36 && t < 0.66 && hash(round(a * 8), round(t * 11), v) > 0.7 ? MANA : 0));
  p.turn(40, 16, 7, 50, (t) => 2.8 - t * 0.6, R.plaster, 2.6, (t, a) => (floor(t * 9 + a) % 3 === 0 ? SHINE[0][1] : 0));
  p.box(2, 14, 50, 46, 18, 54, R.wood, 2);
  p.hipped(-2, 50, 5, 27, 53, 14, (["copper", "ink", "red"] as const)[v % 3]);
  crystal(p, 42, 27, 3, 12, 2.4, GEMS[v % 3]);
  for (const x of [6, 14]) shrub(p, x, 28, 2.8, R.foliage, 3);
}, { frames: 4, fps: 3, room: 8 });
