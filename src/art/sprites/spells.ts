import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { PAPER_LIT, R } from "../palette";
import type { Pen, RoofKind } from "../piece";
import { masonry } from "./buildings";
import { coldfire, orb, SHINE, sparks, WHITE } from "./glade";
import { barrel, chimney, CLOTHS, draw, eave, fence, logs, pot, roof, shrub, smoke, storey, yard, type Ramp, type WallKind } from "./homes";
import { cap, CAPS, crown, crystal, door, flask, GEMS, glowcaps, GOLD, lantern, leafRamp, MANA, moss, pane, ROSE, runes, stalk, trunk, wyvernAt } from "./moon";

/** Houses, schools and holy places of the magic world. */

const { sin, cos, PI, hypot, abs, sqrt, max, round, floor } = Math;
type Lamps = [number, number, number, number][];
const built = (key: string, size: [number, number], height: number, lamps: Lamps, fn: (p: Pen, v: number, f: number) => void, more: { frames?: number; fps?: number; room?: number } = {}) =>
  (v: number, mirror: boolean): Sprite => draw(key, size, height, mirror, lamps, (p, f) => fn(p, v, f), more);
const KINDS: RoofKind[] = ["ink", "red", "copper", "slate", "moss", "clay"];
const NIGHT: Ramp = [R.tile[0], R.tile[0], R.tile[1], R.tile[2], R.tile[3]];

/** Round tower with a pointed roof. */
const turret = (p: Pen, x: number, y: number, z0: number, z1: number, r: number, hat: Ramp, v: number, tall = 1.9) => {
  p.turn(x, y, z0, z1, (t) => r * (1.06 - t * 0.12), R.plaster, 2.7, (t, f) => {
    const row = round(t * (z1 - z0));
    if (t > 0.93) return R.bark[1];
    if (row % 17 > 8 && row % 17 < 14 && abs(f + 0.15) < 0.18) return row % 17 === 9 ? R.bark[1] : PAPER_LIT[2];
    return hash(round(f * 5), row >> 2, v) > 0.85 ? R.plaster[1] : 0;
  });
  p.turn(x, y, z1 - 1, z1 + 1, () => r * 1.3, hat, 1.4);
  p.turn(x, y, z1 + 1, z1 + round(r * tall), (t) => r * 1.22 * (1 - t) ** 1.08 + 0.5, hat, 2.4, (t, f) => (hash(round(f * 3 + t * 4), round(t * 6), v + 5) > 0.86 ? GOLD : 0));
  p.turn(x, y, z1 + round(r * tall), z1 + round(r * tall) + 5, (t) => 1.6 - t, [R.wood[1], GOLD, GOLD], 1.4);
};
/** Dome of glass or tiles. */
const dome = (p: Pen, x: number, y: number, z: number, r: number, ramp: Ramp, s = 2.6, paint?: (t: number, f: number) => number) =>
  p.turn(x, y, z, z + round(r * 1.05), (t) => r * sqrt(max(0.02, 1 - t * t)), ramp, s, paint);
/** Heap of white cloud. */
const cloud = (p: Pen, x: number, y: number, z: number, r: number, seed: number) => {
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + seed + PI * 1.25;
    orb(p, x + cos(a) * r * 0.62, y + sin(a) * r * 0.62, z + round(hash(i, seed, 3) * 3), r * (0.36 + hash(i, seed, 5) * 0.12), R.plaster, 2.9);
  }
  p.turn(x, y, z + 3, z + round(r * 0.6), () => r * 0.72, R.plaster, 3);
};
const star = (p: Pen, x: number, y: number, z: number, slot = GOLD) => {
  const [a, b] = p.at(x, y, z);
  for (const [dx, dy] of [[0, -2], [0, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [0, 1], [-1, 2], [1, 2]]) p.c.set(a + dx, b + dy, dx || dy ? slot : WHITE);
};

// Homes and shops

export const starhouse = built("building.starhouse", [3, 3], 92, [[24, 40, 14, 28], [24, 20, 62, 30]], (p, v) => {
  p.box(2, 2, 0, 46, 46, 3, R.stone, 2, masonry());
  storey(p, 6, 6, 42, 38, 3, 20, v % 2 ? "grey" : "plaster", "gdg", "gwg", R.tile);
  p.hipped(2, 46, 2, 42, 22, 9, KINDS[v % 3], 0.5);
  p.turn(24, 21, 30, 42, () => 14, R.plaster, 2.7, (t, f) => (t > 0.86 ? R.bark[1] : floor((f + 2) * 5) % 2 && t > 0.25 && t < 0.75 ? PAPER_LIT[2] : 0));
  dome(p, 24, 21, 42, 15, [NIGHT, R.water, R.lacquer][v % 3], 2.4, (t, f) => (abs(f + 0.2) < 0.13 && t < 0.85 ? R.bark[0] : hash(round(f * 6 + t * 3), round(t * 7), v) > 0.88 ? GOLD : 0));
  // The spyglass that looks out of the slit.
  for (let i = 0; i < 12; i++) p.turn(26 + i * 0.7, 30 + i * 0.7, 46 + i, 50 + i, () => 2.2 + (i > 9 ? 0.8 : 0), R.wood, 2.6, (t) => (i % 5 === 0 ? GOLD : t < 0 ? 1 : 0));
  lantern(p, 6, 43, 12);
});
export const library = built("building.library", [4, 3], 88, [[14, 44, 12, 26], [44, 44, 12, 26]], (p, v) => {
  p.box(2, 2, 0, 62, 46, 4, R.stone, 2, masonry(8));
  storey(p, 6, 6, 58, 38, 4, 24, v % 2 ? "red" : "grey", "wgddgw", "wgw", R.lacquer);
  roof(p, "fine", 6, 6, 58, 38, 28, 26, KINDS[(v + 2) % 6], "grey", 5);
  turret(p, 54, 32, 4, 48, 7, NIGHT, v, 2.6);
  // A large open book over the way in.
  p.field(18, 42, 39, 46, (x) => 28 + abs(x - 30) * 0.35, 3, (x, y, d) => (d ? R.lacquer[1] : abs(x - 30) < 1 ? R.stone[1] : (y + x) % 3 ? WHITE : R.plaster[1]));
  p.box(10, 42, 0, 16, 46, 9, R.wood, 2, (_f, _a, z) => [R.lacquer[2], R.tile[2], R.foliage[3]][floor(z / 3) % 3]);
  p.box(22, 41, 0, 27, 45, 6, R.wood, 2, (_f, _a, z) => [R.foliage[3], GOLD, R.lacquer[2]][floor(z / 2) % 3]);
}, { room: 12 });
const sign = (p: Pen, x: number, y: number, z: number, ink: (a: number, b: number) => number) => {
  p.box(x, y, z + 9, x + 10, y + 1, z + 10, R.bark, 2);
  p.iso.planeY(y + 1, x + 1, x + 10, z, z + 9, (a, b) => ink(a - x - 5, b - z - 4) || (hypot(a - x - 5, b - z - 4) < 4.6 ? R.wood[3] : 0));
};
export const wandshop = built("building.wandshop", [2, 2], 66, [[14, 28, 12, 24]], (p, v) => {
  yard(p, 32, 32, 2);
  storey(p, 4, 4, 28, 24, 0, 20, v % 2 ? "dark" : "wood", "wd", "wg", R.tile);
  roof(p, "across", 4, 4, 28, 24, 20, 24, KINDS[v % 6], v % 2 ? "dark" : "wood", 4);
  sign(p, 2, 26, 12, (a, b) => (abs(a - b) < 1 && abs(a) < 4 ? R.bark[0] : a > 2 && b > 2 ? MANA : 0));
  for (let i = 0; i < 4; i++) p.line([22 + i * 2, 29, 0], [22 + i * 2, 27, 11 + (i % 2) * 3], R.wood[i % 4]);
  p.box(20, 27, 0, 31, 31, 5, R.wood, 2);
  star(p, 16, 28, 36);
  chimney(p, 23, 8, 20, 48);
});
export const broomshop = built("building.broomshop", [3, 2], 64, [[12, 28, 12, 24]], (p, v) => {
  yard(p, 48, 32, 1);
  storey(p, 3, 4, 30, 24, 0, 18, "log", "dwo", "w");
  roof(p, "along", 3, 4, 30, 24, 18, 18, v % 2 ? "straw" : "moss", "log", 4);
  chimney(p, 8, 9, 18, 46);
  p.box(33, 8, 0, 47, 11, 22, R.bark, 1);
  for (let i = 0; i < 4; i++) {
    const x = 35 + i * 3.4;
    p.line([x, 13, 8], [x, 12, 24], R.wood[3]);
    p.turn(x, 14, 1, 9, (t) => 2.2 - t * 1.2, R.sand, 2, (t) => (t > 0.7 && t < 0.9 ? [R.lacquer[2], MANA, GOLD, ROSE][(i + v) % 4] : 0));
  }
  eave(p, 32, 48, 6, 18, 23, v % 2 ? "straw" : "moss");
  logs(p, 34, 46, 25, 3);
});
export const alchemy = built("building.alchemy", [3, 3], 88, [[16, 40, 12, 26], [38, 40, 12, 30]], (p, v, f) => {
  yard(p, 48, 48, 2);
  storey(p, 5, 5, 34, 34, 0, 21, v % 2 ? "ochre" : "grey", "gdw", "wgw");
  roof(p, "across", 5, 5, 34, 34, 21, 24, KINDS[(v + 1) % 6], "ochre", 4);
  // Copper still: a round kettle with a pipe that winds down to a jar.
  p.turn(40, 14, 0, 6, () => 6, R.stone, 2.4);
  p.turn(40, 14, 6, 22, (t) => 6.4 * sqrt(max(0.08, 1 - (t * 1.7 - 0.8) ** 2)), R.wood, 2.4, (t) => (abs(t - 0.5) < 0.05 ? GOLD : 0));
  p.turn(40, 14, 20, 36, (t) => 2.4 - t * 1.2, R.wood, 2.4);
  p.line([40, 14, 35], [40, 32, 28], R.wood[3]);
  for (let i = 0; i < 40; i++) p.dot(40 + cos(i * 0.6) * 3, 33 + sin(i * 0.6) * 3, 28 - i * 0.45, R.wood[2 + (i % 2)]);
  const s = SHINE[v % 3];
  p.turn(40, 34, 0, 10, (t) => (t > 0.75 ? 1.6 : 4), [R.water[2], s[1], s[1]], 1.6);
  for (let i = 0; i < 4; i++) p.dot(40 + sin(i * 2 + f) * 2, 34, 11 + ((i * 6 + f * 4) % 18), s[1]);
  chimney(p, 11, 11, 24, 58);
  smoke(p, 11, 11, 59, f);
  for (let i = 0; i < 3; i++) flask(p, 10 + i * 6, 39, 0, i + v);
}, { frames: 4, fps: 4 });
export const bakery = built("building.bakery", [3, 2], 66, [[20, 28, 12, 26]], (p, v, f) => {
  const icing = [R.sakura, R.plaster, R.water][v % 3];
  storey(p, 3, 3, 40, 24, 0, 20, "ochre", "gdo", "g", R.wood, v);
  // Roof of cake with icing that runs over the rim.
  p.field(-1, 44, -1, 29, (x, y) => 19 + 15 * sqrt(max(0, 1 - ((y - 14) / 16) ** 2)) + (x % 8 < 4 ? 0.4 : 0), 5, (x, y, d) => (d > 3 ? R.wood[1] : d > 1 ? R.wood[3] : y > 25 && (x + 40) % 7 < 3 ? R.wood[2] : hash(x >> 1, y >> 1, v) > 0.87 ? [ROSE, GOLD, MANA, R.foliage[3]][(x + y) & 3] : icing[Math.min(icing.length - 1, (y > 15 ? 3 : 2) + (hash(x, y, 2) > 0.8 ? 1 : 0))]));
  for (let i = 0; i < 4; i++) p.cast(0, i * 3, 18, 43, 28 - i * 3, 22 + i * 4);
  for (const x of [8, 22, 36]) orb(p, x, 13, 34, 3, R.lacquer, 2.6);
  chimney(p, 36, 6, 26, 48);
  smoke(p, 36, 6, 49, f);
  p.box(6, 27, 0, 30, 31, 7, R.wood, 2);
  for (let i = 0; i < 5; i++) p.turn(9 + i * 4.6, 29, 7, 10, (t) => 2 - t, i % 2 ? R.wood : icing, 2.6);
}, { frames: 4, fps: 3 });
export const cloudhouse = built("building.cloudhouse", [3, 3], 92, [[24, 36, 34, 34]], (p, v, f) => {
  const up = 10 + [0, 1, 2, 1][f];
  cloud(p, 24, 24, up, 21, v);
  const z = up + 12;
  storey(p, 12, 12, 36, 32, z, 16, "plaster", "gd", "g", R.tile);
  roof(p, "hip", 12, 12, 36, 32, z + 16, 18, KINDS[(v + 2) % 6], "plaster", 4);
  turret(p, 34, 14, z, z + 26, 5, [NIGHT, R.sakura, R.water][v % 3], v, 2.8);
  star(p, 22, 33, z + 22);
  for (const [x, y] of [[7, 32], [38, 36]]) orb(p, x, y, z - 2, 4.6, R.plaster, 3);
}, { frames: 4, fps: 2, room: 14 });
export const crystalhome = built("building.crystalhome", [2, 2], 66, [[14, 26, 12, 26], [16, 14, 40, 26]], (p, v) => {
  const gem = GEMS[v % 3];
  p.box(2, 2, 0, 30, 30, 3, R.stone, 3, masonry(6));
  p.turn(15, 14, 3, 48, (t) => (t < 0.55 ? 11.4 - t * 2 : 10.3 * max(0.03, (1 - t) / 0.45)), gem, 2, (t, f) => {
    if (abs(f + 0.32) < 0.06 || abs(f - 0.34) < 0.05) return gem[4];
    return f < -0.32 ? gem[3] : f < 0.34 ? gem[t > 0.55 ? 3 : 2] : gem[1];
  });
  door(p, 13, 25, 3, 13, 8);
  pane(p, 21, 22, 16, 3);
  crystal(p, 26, 26, 3, 14, 3, gem);
  crystal(p, 4, 27, 3, 9, 2.2, gem);
});
export const witchhut = built("building.witchhut", [2, 2], 84, [[14, 28, 30, 28]], (p, v, f) => {
  moss(p, 32, 32);
  // It stands on the legs of a bird.
  for (const [x, y] of [[10, 12], [20, 20]]) {
    p.line([x, y, 14], [x + 2, y + 2, 7], R.wood[3]);
    p.line([x + 1, y, 14], [x + 3, y + 2, 7], R.wood[1]);
    p.box(x + 1, y + 1, 1, x + 3, y + 3, 8, R.wood, 3);
    for (const d of [-3, 0, 3]) p.line([x + 2, y + 3, 1], [x + 2 + d, y + 7, 0], R.wood[3]);
  }
  p.box(3, 3, 14, 29, 27, 17, R.wood, 1);
  storey(p, 5, 5, 27, 24, 17, 16, "dark", "gd", "g");
  // Crooked hat of a roof.
  const hat = [R.tile, R.lacquer, R.bark][v % 3];
  for (let i = 0; i < 30; i++) {
    const t = i / 30;
    p.turn(16 + t * t * 7, 14 - t * t * 5, 32 + i, 34 + i, () => 17 * (1 - t) ** 1.15 + 0.7, hat, 1.8 + (i % 6 < 1 ? -0.8 : 0.3), () => (i === 5 ? GOLD : 0));
  }
  for (let z = 1; z < 16; z += 3) p.box(4, 27, z, 11, 28, z + 1, R.wood, 3);
  orb(p, 28, 28, 6 + (f % 2), 2.4, SHINE[v % 3], 1.2);
}, { frames: 2, fps: 1.5, room: 12 });
export const pumpkinhouse = built("building.pumpkinhouse", [2, 2], 56, [[14, 27, 12, 28]], (p, v) => {
  moss(p, 32, 32);
  const skin: Ramp = v % 3 === 2 ? R.foliage : [R.lacquer[1], R.lacquer[2], R.lamp[0], R.lamp[1]];
  p.turn(15, 14, 0, 30, (t) => 14 * sqrt(max(0.3, 1 - (t * 1.7 - 0.8) ** 2)), skin, 2, (_t, f) => (abs(((f + 2) * 3.5) % 1) < 0.14 ? skin[0] : 0));
  door(p, 13, 27, 0, 14, 9);
  pane(p, 23, 22, 13, 3.2);
  pane(p, 5, 24, 15, 2.6);
  p.turn(15, 14, 29, 40, (t) => 3.4 - t * 1.4, R.foliage, 2.2);
  for (let i = 0; i < 26; i++) p.dot(15 + i * 0.5, 14 + sin(i * 0.5) * 3, 36 - i * 0.5, R.foliage[3]);
  shrub(p, 27, 26, 4, R.foliage);
  glowcaps(p, [[4, 29]], v);
});
export const teapothouse = built("building.teapothouse", [2, 2], 60, [[14, 27, 12, 26]], (p, v, f) => {
  p.turn(15, 15, 0, 2, () => 15, R.wood, 2.6);
  const clay = [R.plaster, R.water, R.sakura, R.lacquer][v % 4];
  p.turn(15, 14, 2, 28, (t) => 13 * sqrt(max(0.3, 1 - (t * 1.7 - 0.75) ** 2)), clay, 2.5, (t, a) => (abs(t - 0.62) < 0.03 || abs(t - 0.5) < 0.02 ? [R.tile[1], WHITE, R.lacquer[2], GOLD][v % 4] : t > 0.52 && t < 0.6 && floor((a + 2) * 7) % 2 ? [R.tile[2], WHITE, WHITE, GOLD][v % 4] : 0));
  p.turn(15, 14, 28, 34, (t) => 8 * sqrt(max(0.1, 1 - t * t)), clay, 2.8);
  orb(p, 15, 14, 34, 2, clay, 2.4);
  door(p, 12, 27, 2, 12, 8);
  pane(p, 21, 23, 15, 2.8);
  for (let i = 0; i < 10; i++) p.turn(27 + i * 0.5, 12, 10 + i * 1.8, 14 + i * 1.8, () => 2.7 - i * 0.1, clay, 2.4);
  smoke(p, 32, 12, 31, f);
  for (let i = 0; i < 24; i++) p.turn(0 - sin((i / 23) * PI) * 5, 18, 9 + round(i * 0.7), 11 + round(i * 0.7), () => 1.3, clay, 2.4);
}, { frames: 4, fps: 3, room: 14 });
export const shellhouse = built("building.shellhouse", [2, 2], 56, [[14, 27, 10, 26]], (p, v) => {
  const c = [R.sakura, R.sand, R.water, R.plaster][v % 4];
  p.turn(16, 16, 0, 2, () => 15, R.sand, 3);
  // Coil after coil, each smaller and set back a little.
  for (let i = 0; i < 6; i++) p.turn(14 + i * 1.3, 15 - i * 1.2, 2 + i * 6, 11 + i * 6, (t) => (13 - i * 2.1) * sin(PI * (0.2 + t * 0.62)), c, 2.4, (t, f) => (t < 0.14 ? c[0] : floor((f + 2) * 6 + i) % 5 === 0 ? c[1] : 0));
  door(p, 11, 26, 2, 12, 9);
  pane(p, 21, 23, 11, 2.6);
  for (const [x, y] of [[27, 28], [4, 29]]) orb(p, x, y, 0, 2, SHINE[(v + 1) % 3], 1.4);
});
export const burrow = built("building.burrow", [3, 2], 44, [[16, 28, 10, 24], [36, 27, 10, 20]], (p, v, f) => {
  p.field(0, 48, 0, 27, (x, y) => 24 * sqrt(max(0, 1 - ((x - 24) / 24) ** 2 - ((y - 10) / 26) ** 2)), 3, (x, y, d) => (d ? R.grass[2] : hash(x >> 1, y >> 1, v) > 0.94 ? SHINE[(x + y) % 3][1] : R.grass[hash(x >> 1, y >> 1, 3) > 0.55 ? 4 : 3]));
  p.cast(6, 2, 0, 42, 24, 18);
  p.box(5, 24, 0, 43, 27, 16, R.stone, 3, masonry(6));
  p.box(5, 23, 16, 43, 28, 18, R.wood, 2);
  // Round door.
  p.iso.planeY(28, 9, 24, 0, 15, (x, z) => {
    const d = hypot(x + 0.5 - 16, z + 0.5 - 7);
    return d > 7 ? 0 : d > 5.6 ? R.wood[3] : hypot(x - 18, z - 7) < 1 ? GOLD : [R.foliage, R.lacquer, R.water][v % 3][x % 3 ? 2 : 1];
  });
  for (const x of [30, 38]) pane(p, x, 28, 9, 3);
  chimney(p, 34, 8, 14, 32);
  smoke(p, 34, 8, 33, f);
  pot(p, 26, 30, v);
}, { frames: 4, fps: 3 });
/** Lifts its garden and its house into the air. */
export const skyisle = built("building.skyisle", [3, 3], 116, [[24, 34, 62, 34]], (p, v, f) => {
  const up = 16 + [0, 1, 2, 1][f];
  p.turn(24, 24, up, up + 26, (t) => 2 + t ** 0.7 * 19, R.earth, 2, (t, a) => (hash(round(a * 9), round(t * 7), v) > 0.7 ? R.stone[2] : 0));
  p.turn(24, 24, up + 26, up + 30, (t) => 22 - t, R.grass, 3);
  const z = up + 30;
  if (v % 2) (stalk(p, 20, 18, z, 14, 7), door(p, 18, 25, z, 10, 7), cap(p, 20, 18, z + 13, 13, 12, CAPS[v % 7], v));
  else (storey(p, 10, 10, 30, 28, z, 15, "wood", "gd", "g"), roof(p, "across", 10, 10, 30, 28, z + 15, 16, KINDS[v % 6], "wood", 3));
  p.turn(35, 18, z, z + 12, () => 1.3, R.bark, 2);
  crown(p, 35, 18, z + 9, 6, leafRamp(v), v);
  for (let i = 0; i < 26; i++) p.dot(34, 40, z - 1 - i, (i + f) % 3 ? MANA : WHITE);
  for (const [x, y, q] of [[8, 34, -8], [42, 36, -14], [30, 44, -20]]) p.turn(x, y, up + 14 + q + (f % 2), up + 18 + q + (f % 2), (t) => 1 + t * 2.4, R.stone, 2.4);
}, { frames: 4, fps: 2, room: 12 });

// Large houses and works

export const magicschool = built("building.magicschool", [5, 4], 132, [[40, 54, 16, 36], [12, 50, 40, 24], [70, 50, 40, 24]], (p, v) => {
  p.box(1, 1, 0, 79, 63, 5, R.stone, 2, masonry(8));
  const hat = [NIGHT, R.lacquer, R.water][v % 3];
  turret(p, 14, 14, 5, 78, 8, hat, v, 3);
  storey(p, 12, 10, 68, 42, 5, 26, "grey", "wgwwgw", "wgw", R.tile);
  storey(p, 18, 12, 62, 38, 31, 16, "grey", "ggggg", "gg", R.tile);
  roof(p, "along", 18, 12, 62, 38, 47, 24, KINDS[v % 3 === 0 ? 0 : v % 3], "grey", 5);
  turret(p, 66, 14, 5, 88, 9, hat, v + 1, 3);
  storey(p, 30, 42, 50, 54, 5, 24, "grey", "d", "w", R.tile);
  roof(p, "across", 30, 42, 50, 54, 29, 17, KINDS[v % 3], "grey", 3);
  star(p, 40, 58, 38);
  turret(p, 14, 48, 5, 52, 7, hat, v + 2, 2.8);
  turret(p, 68, 48, 5, 58, 7, hat, v + 3, 2.8);
  for (const x of [26, 54]) lantern(p, x, 60, 14);
}, { room: 12 });
export const crystalpalace = built("building.crystalpalace", [6, 6], 168, [[48, 84, 16, 44], [48, 40, 90, 90], [16, 80, 40, 30], [80, 80, 40, 30]], (p, v) => {
  const gem = GEMS[v % 3];
  p.box(1, 1, 0, 95, 95, 5, R.stone, 3, masonry(8));
  p.box(7, 7, 5, 89, 89, 10, R.plaster, 2, (f, a) => (f !== "top" && a % 8 === 0 ? R.plaster[1] : 0));
  const tower = (x: number, y: number, h: number, r: number) => {
    turret(p, x, y, 10, 10 + h, r, gem as Ramp, v + x, 0.1);
    crystal(p, x, y, 10 + h, r * 4.4, r * 0.95, gem);
  };
  tower(17, 17, 56, 8);
  tower(78, 17, 48, 8);
  storey(p, 22, 20, 74, 66, 10, 30, "plaster", "gwggwg", "gwgw", R.tile);
  p.hipped(17, 79, 15, 71, 39, 12, "copper", 0.45);
  storey(p, 32, 28, 64, 56, 46, 20, "plaster", "ggg", "gg", R.tile);
  p.hipped(28, 68, 24, 60, 65, 10, "copper", 0.5);
  crystal(p, 48, 42, 68, 76, 12, gem);
  for (const [x, y] of [[34, 50], [62, 50], [60, 32]]) crystal(p, x, y, 66, 30, 4.4, gem);
  tower(17, 78, 48, 8);
  storey(p, 36, 66, 60, 80, 10, 24, "plaster", "gdg", "g", R.tile);
  roof(p, "across", 36, 66, 60, 80, 34, 18, "copper", "plaster", 3);
  for (let i = 0; i < 4; i++) p.box(38, 80 + i * 3, 5, 58, 83 + i * 3, 10 - i, R.stone, 3);
  tower(78, 78, 56, 8);
}, { room: 10 });
export const skydock = built("building.skydock", [4, 3], 116, [[12, 40, 14, 26], [40, 24, 62, 40]], (p, v, f) => {
  yard(p, 64, 48, 2);
  for (const [x, y] of [[8, 8], [22, 8], [8, 24], [22, 24]]) p.post(x, y, 0, 34, R.wood, 1);
  for (const z of [14, 28]) p.box(7, 25, z, 23, 26, z + 2, R.wood, 2);
  storey(p, 5, 28, 26, 42, 0, 17, "wood", "dw", "w");
  eave(p, 3, 28, 27, 47, 17, KINDS[v % 6]);
  p.box(4, 4, 34, 30, 28, 37, R.wood, 2);
  // Ship that hangs from a long balloon.
  const up = 54 + [0, 1, 2, 1][f];
  for (let i = 0; i < 28; i++) p.box(26 + i, 17, up + round(abs(i - 14) ** 2 * 0.03), 27 + i, 31, up + 8, R.bark, 2, (q, _a, z) => (q === "top" ? R.wood[2] : z === up + 5 ? GOLD : 0));
  for (const x of [28, 34, 46, 52]) p.line([x, 30, up + 8], [x, 26, up + 22], R.sand[2]);
  const c = CLOTHS[(v * 2 + 1) % 7];
  for (let i = 0; i < 44; i++) {
    const t = i / 43;
    p.turn(18 + i, 24, up + 28 - round(10 * sin(PI * (0.08 + t * 0.84))), up + 28 + round(10 * sin(PI * (0.08 + t * 0.84))), (q) => 10 * sin(PI * (0.08 + t * 0.84)) * sqrt(max(0.05, 1 - (q * 2 - 1) ** 2)) * 0.7, i % 11 < 2 ? R.plaster : c, 2.2);
  }
  for (let k = -5; k <= 5; k++) p.dot(25, 24 + (f % 2 ? k : k * 0.3), up + 4 + (f % 2 ? 0 : k), R.bark[2]);
}, { frames: 4, fps: 4, room: 16 });
export const clocktower = built("building.clocktower", [2, 2], 116, [[16, 26, 74, 36]], (p, v, f) => {
  p.box(2, 2, 0, 30, 30, 4, R.stone, 2, masonry());
  const wall = v % 2 ? R.earth : R.stone;
  p.box(5, 5, 4, 27, 27, 58, wall, 3, masonry(6));
  door(p, 16, 27, 4, 15, 10);
  for (const z of [30, 44]) p.iso.planeY(27, 14, 18, z, z + 7, () => PAPER_LIT[2]);
  p.box(3, 3, 58, 29, 29, 61, R.stone, 4);
  p.box(5, 5, 61, 27, 27, 82, wall, 3);
  p.iso.planeY(27, 6, 27, 61, 82, (x, z) => {
    const [a, b] = [x + 0.5 - 16, z + 0.5 - 71.5];
    const d = hypot(a, b);
    if (d > 9.4) return 0;
    if (d > 8) return GOLD;
    const hand = f * (PI / 2);
    const [u, w] = [a * cos(hand) + b * sin(hand), -a * sin(hand) + b * cos(hand)];
    return (abs(w) < 0.8 && u > -1 && u < 6.4) || (abs(a + b) < 1 && a > 0 && a < 3) ? R.bark[0] : d > 6.4 && (abs(a) < 0.8 || abs(b) < 0.8) ? R.lacquer[2] : PAPER_LIT[2];
  });
  p.box(3, 3, 82, 29, 29, 84, R.stone, 4);
  p.hipped(1, 31, 1, 31, 83, 24, KINDS[v % 4]);
  crystal(p, 16, 16, 104, 9, 2, GEMS[v % 3]);
}, { frames: 4, fps: 1 });
export const griffinstable = built("building.griffinstable", [4, 3], 66, [[14, 40, 12, 24]], (p, v) => {
  yard(p, 64, 48, 0);
  storey(p, 4, 4, 58, 24, 0, 22, "log", "hhhd", "w", R.bark);
  roof(p, "along", 4, 4, 58, 24, 22, 20, v % 2 ? "straw" : "clay", "log", 5);
  for (const x of [11, 24, 38]) {
    p.turn(x, 27, 9, 14, () => 2.6, R.plaster, 2.8);
    p.turn(x, 28, 13, 18, (t) => 2.6 - t, R.plaster, 3);
    p.box(x, 30, 14, x + 2, 33, 15, R.lamp, 1);
    p.dot(x + 1, 31, 17, R.bark[0]);
  }
  for (let i = 0; i < 3; i++) p.turn(50, 34 + i * 3, 0, 6, () => 3.6, R.sand, 2.6);
  fence(p, "board", "x", 45, 3, 44);
  p.box(48, 28, 0, 61, 32, 4, R.wood, 1);
});
export const glasshouse = built("building.glasshouse", [3, 3], 62, [[24, 24, 14, 44]], (p, v) => {
  p.box(2, 2, 0, 46, 46, 6, R.stone, 3, masonry(6));
  p.box(5, 5, 6, 43, 43, 7, R.bark, 1);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const [x, y] = [12 + i * 12, 12 + j * 12];
    if ((i + j + v) % 3 === 0) (stalk(p, x, y, 6, 10, 1.6), cap(p, x, y, 16, 6, 6, R.lacquer, i));
    else if ((i + j + v) % 3 === 1) shrub(p, x, y, 6, leafRamp(i + v), 7);
    else crystal(p, x, y, 7, 16, 2.6, GEMS[(i + v) % 3]);
  }
  // Frame of glass: only its bars and a few gleams are drawn.
  const [lo, hi, z0, z1] = [5, 43, 7, 26];
  p.cast(5, 5, 6, 43, 43, 30);
  p.iso.planeY(hi, lo, hi, z0, z1, (x, z) => ((x - lo) % 8 === 0 || z === z1 - 1 ? WHITE : (x + z) % 17 < 2 ? R.water[5] : 0));
  p.iso.planeX(hi, lo, hi, z0, z1, (y, z) => ((y - lo) % 8 === 0 || z === z1 - 1 ? R.plaster[2] : (y + z) % 19 < 2 ? R.water[5] : 0));
  p.field(lo, hi + 1, lo, hi + 1, (x, y) => 26 + 16 * (1 - max(abs(x - 24), abs(y - 24)) / 19.5), 1, (x, y) => {
    const [a, b] = [abs(x - 24), abs(y - 24)];
    return abs(a - b) < 0.8 || (a > b ? (y - lo) % 8 === 0 : (x - lo) % 8 === 0) ? (x + y > 48 ? WHITE : R.plaster[1]) : (x * 2 + y) % 23 < 2 ? R.water[5] : 0;
  });
  crystal(p, 24, 24, 42, 8, 1.8, GEMS[v % 3]);
});
export const manabath = built("building.manabath", [3, 3], 60, [[30, 32, 8, 44], [12, 30, 14, 26]], (p, v, f) => {
  p.box(1, 1, 0, 47, 47, 4, R.stone, 3, masonry(8));
  storey(p, 4, 4, 44, 16, 4, 17, v % 2 ? "tiles" : "plaster", "ggdg", "g", R.tile);
  for (const x of [12, 24, 36]) dome(p, x, 10, 21, 7, [R.water, R.sakura, NIGHT][(v + x / 12) % 3], 2.6);
  dome(p, 24, 10, 24, 10, [R.water, R.lacquer][v % 2], 2.6, (t, a) => (floor((a + 2) * 4) % 2 && t < 0.8 ? 0 : GOLD));
  p.iso.top(4, 7, 42, 21, 43, (x, y) => {
    const d = max(abs(x - 24) / 17, abs(y - 32) / 10.5);
    return d > 1 ? 0 : d > 0.88 ? R.plaster[3] : (round(sin(x * 0.4 + f) * 2) + y + f) % 6 < 2 ? MANA : R.water[4];
  });
  for (let i = 0; i < 7; i++) p.dot(12 + i * 4, 28 + ((i * 5) % 11), 6 + ((i * 5 + f * 3) % 16), i % 2 ? R.plaster[2] : WHITE);
  for (const [x, y] of [[4, 44], [44, 44]]) crystal(p, x, y, 4, 13, 2.6, GEMS[v % 3]);
}, { frames: 4, fps: 3 });
/** Striped tent where conjurers show their tricks. */
export const magiccircus = built("building.magiccircus", [4, 4], 104, [[32, 58, 14, 40], [10, 58, 14, 24]], (p, v) => {
  yard(p, 64, 64, 0);
  const c = [R.lacquer, R.tile, R.sakura][v % 3];
  const stripe = (f: number) => floor((f + 2) * 6) % 2;
  p.turn(31, 29, 0, 24, () => 25, c, 2.2, (t, f) => (t > 0.92 ? GOLD : stripe(f) ? R.plaster[f < 0 ? 3 : 2] : 0));
  p.turn(31, 29, 24, 27, () => 28, c, 2, (_t, f) => (floor((f + 2) * 12) % 2 ? GOLD : 0));
  p.turn(31, 29, 27, 66, (t) => 27 * (1 - t) ** 1.35 + 2, c, 2.4, (_t, f) => (stripe(f) ? R.plaster[f < 0.1 ? 3 : 2] : 0));
  p.turn(31, 29, 66, 72, () => 3, R.lamp, 1.2);
  p.post(31, 29, 72, 92, R.wood, 2);
  p.cloth(29, 32, 43, 82, 91, (x, z) => (abs(z - 4) < 4.5 - x * 0.4 ? GOLD : 0));
  p.iso.planeY(56, 24, 40, 0, 20, (x, z) => (z < 20 - abs(x - 32) * 0.7 ? (abs(x - 32) > z * 0.1 + 4 ? c[1] : R.bark[0]) : 0));
  for (const x of [12, 52]) {
    p.post(x, 58, 0, 24, R.wood, 2);
    orb(p, x, 58, 24, 3, SHINE[(v + x) % 3], 1.2);
  }
  star(p, 32, 57, 26);
}, { room: 10 });
export const runebank = built("building.runebank", [3, 3], 82, [[24, 44, 12, 30]], (p, v) => {
  for (let i = 0; i < 3; i++) p.box(1 + i, 1 + i, i * 2, 47 - i, 47 - i, i * 2 + 2, R.stone, 3);
  const m = masonry(7);
  p.box(7, 7, 6, 41, 34, 32, R.stone, 3, (q, a, z) => runes(24, v, GOLD)(q, a, z) || m(q, a, z));
  door(p, 24, 34, 6, 18, 12);
  for (const x of [9, 17, 31, 39]) p.turn(x, 40, 6, 32, (t) => (t < 0.08 || t > 0.9 ? 3 : 2.1), R.plaster, 2.8);
  p.box(5, 5, 32, 43, 44, 36, R.stone, 4);
  p.gableFront(43, 5, 43, 36, 36, 14, [4, 44], (x, z) => (hypot(x - 24, z - 41) < 3.6 ? GOLD : R.stone[3]));
  p.gableY(4, 44, 4, 44, 36, 14, v % 2 ? "copper" : "slate");
  p.turn(24, 20, 44, 52, () => 7, R.stone, 3);
  dome(p, 24, 20, 52, 8, [R.wood[1], R.lamp[0], R.lamp[1], R.lamp[2]], 1.6);
});
export const magemill = built("building.magemill", [3, 3], 104, [[20, 36, 12, 28]], (p, v, f) => {
  moss(p, 48, 48);
  p.turn(20, 20, 0, 6, () => 15, R.stone, 2.6);
  p.turn(20, 20, 6, 58, (t) => 13 - t * 4.5, R.plaster, 2.8, (t, a) => (t > 0.94 ? R.bark[1] : hash(round(a * 5), round(t * 14), v) > 0.86 ? R.plaster[1] : 0));
  door(p, 18, 33, 6, 15, 9);
  pane(p, 20, 31, 32, 3);
  p.turn(20, 20, 58, 76, (t) => 12 * (1 - t) ** 0.9 + 0.6, CAPS[v % 7], 2.4);
  // Sails of light turn in front.
  const [cx, cz] = [20, 56];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + (f / 4) * (PI / 2) + 0.2;
    for (let r = 3; r < 33; r++) for (let w = 0; w < (r > 8 ? 7 : 1); w++) {
      const [x, z] = [cx + cos(a) * r - sin(a) * w, cz + sin(a) * r + cos(a) * w];
      p.dot(x, 34, z, w === 0 ? R.wood[2] : r % 6 === 0 || w === 6 ? WHITE : (r + w) % 2 ? SHINE[v % 3][1] : R.water[5]);
    }
  }
  orb(p, cx, 34, cz - 2, 2.4, R.lamp, 1.2);
  barrel(p, 38, 38, 0, 8);
  logs(p, 34, 44, 28, 3);
}, { frames: 4, fps: 6, room: 14 });

// Wonders

export const staraltar = built("building.staraltar", [2, 2], 50, [[16, 16, 26, 44]], (p, v, f) => {
  for (let i = 0; i < 3; i++) p.box(2 + i * 4, 2 + i * 4, i * 4, 30 - i * 4, 30 - i * 4, i * 4 + 4, R.stone, 2 + (i % 2), masonry(6));
  p.iso.top(12, 10, 22, 10, 22, (x, y) => (abs(x - 15.5) + abs(y - 15.5) < 5 ? SHINE[v % 3][1] : 0));
  const s = SHINE[v % 3];
  const [x, y] = p.at(16, 16, 28 + [0, 1, 2, 1][f]);
  for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) {
    const d = abs(a) ** 0.62 + abs(b) ** 0.62;
    if (d < 3.7) p.c.set(x + a, y + b, d < 2.3 ? WHITE : a + b < 0 ? s[1] : s[0]);
  }
  p.cast(12, 12, 20, 20, 20, 36);
  for (const [a, b] of [[4, 4], [28, 4], [4, 28], [28, 28]]) crystal(p, a, b, 4, 9, 1.8, GEMS[v % 3]);
}, { frames: 4, fps: 3 });
export const magictemple = built("building.magictemple", [5, 4], 108, [[40, 54, 16, 40], [40, 24, 66, 40]], (p, v, f) => {
  for (let i = 0; i < 3; i++) p.box(1 + i * 2, 1 + i * 2, i * 2, 79 - i * 2, 63 - i * 2, i * 2 + 2, R.stone, 3);
  storey(p, 16, 12, 64, 40, 6, 28, "plaster", "gwddwg", "gwg", R.tile);
  for (let i = 0; i < 7; i++) p.turn(72, 10 + i * 7, 6, 34, (t) => (t < 0.08 || t > 0.9 ? 3 : 2), R.plaster, 2.8);
  for (let i = 0; i < 9; i++) p.turn(8 + i * 8, 53, 6, 34, (t) => (t < 0.08 || t > 0.9 ? 3 : 2), R.plaster, 2.8);
  p.box(5, 5, 34, 75, 57, 38, R.stone, 4, (q, a, z) => runes(33, v)(q, a, z));
  p.hipped(2, 78, 2, 60, 37, 14, v % 2 ? "ink" : "copper", 0.5);
  p.turn(40, 30, 44, 54, () => 15, R.plaster, 2.8, (t, a) => (floor((a + 2) * 5) % 2 && t > 0.2 && t < 0.8 ? PAPER_LIT[2] : 0));
  dome(p, 40, 30, 54, 16, [R.water, NIGHT][v % 2], 2.6, (t, a) => (hash(round(a * 6), round(t * 7), v) > 0.9 ? GOLD : 0));
  // A crystal floats over the dome, with stars around it.
  const up = 74 + [0, 1, 2, 1][f];
  crystal(p, 40, 30, up, 20, 4.4, GEMS[v % 3]);
  star(p, 32, 36, up + 14);
  star(p, 50, 34, up + 6);
}, { frames: 4, fps: 3 });
export const guardian = built("building.guardian", [2, 2], 78, [[16, 20, 52, 26]], (p, v) => {
  p.box(2, 2, 0, 30, 30, 6, R.stone, 2, masonry());
  const s = v % 2 ? R.sand : R.stone;
  p.turn(16, 16, 6, 40, (t) => 10 - t * 2.4, s, 2.8, (t, f) => (floor((f + 2) * 5) % 3 === 0 && t < 0.8 ? s[1] : t > 0.82 && t < 0.88 ? GOLD : 0));
  for (const [x, y] of [[8, 22], [22, 8]]) p.turn(x, y, 18, 38, (t) => 2.6 + t, s, 2.6);
  orb(p, 16, 16, 40, 5.4, s, 2.8);
  p.turn(16, 16, 47, 60, (t) => 7 * (1 - t) + 0.6, s, 2.4);
  const [x, y] = p.at(16, 16, 45);
  for (const d of [-3, 2]) (p.c.set(x + d, y + 1, MANA), p.c.set(x + d + 1, y + 1, MANA));
  // Sword held before the chest.
  p.box(18, 24, 8, 20, 26, 30, R.tile, 4);
  p.box(15, 24, 29, 24, 26, 31, R.lamp, 1);
  p.box(18, 24, 31, 20, 26, 36, R.lacquer, 2);
  for (const [a, b] of [[28, 28], [4, 28]]) shrub(p, a, b, 3, R.foliage, 4);
});
export const dragonstatue = built("building.dragonstatue", [3, 3], 82, [[8, 42, 14, 26], [42, 42, 14, 26]], (p, v, f) => {
  p.box(2, 2, 0, 46, 46, 5, R.stone, 2, masonry(8));
  p.box(8, 8, 5, 40, 40, 14, R.stone, 3, (q, a, z) => runes(7, v, GOLD)(q, a, z) || masonry(6)(q, a, z));
  const skin = [R.tile, R.wood, R.water][v % 3];
  wyvernAt(p, 22, 24, 16, 7, skin, skin);
  for (const [x, y] of [[7, 42], [42, 42]]) (p.turn(x, y, 5, 11, (t) => 2 + t * 2.4, R.tile, 2), coldfire(p, x, y, 10, f, 0.9, SHINE[v % 2]));
}, { frames: 4, fps: 6, room: 16 });
export const worldtree = built("building.worldtree", [5, 5], 178, [[40, 52, 30, 50], [22, 40, 90, 60], [60, 40, 100, 60]], (p, v) => {
  moss(p, 80, 80);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.3;
    for (let k = 0; k < 13; k++) p.turn(40 + cos(a) * (10 + k * 1.9), 40 + sin(a) * (10 + k * 1.9), 0, max(2, 11 - k), () => 3.2 - k * 0.15, R.bark, 2.3);
  }
  trunk(p, 40, 40, 0, 98, 13);
  door(p, 40, 55, 2, 18, 11);
  for (const [x, z] of [[36, 36], [45, 52]]) pane(p, x, 53 - z * 0.05, z, 3);
  const ramp = [R.foliage, R.water, R.sakura][v % 3];
  crown(p, 18, 24, 74, 18, ramp, v + 1);
  crown(p, 62, 22, 82, 19, ramp, v + 2);
  crown(p, 38, 30, 102, 24, ramp, v + 3);
  crown(p, 22, 54, 72, 17, ramp, v + 4);
  crown(p, 60, 52, 80, 18, ramp, v + 5);
  sparks(p, 40, 44, 34, 60, 70, 46, v, [MANA, WHITE, GOLD]);
  for (const [x, y] of [[8, 60], [62, 70], [70, 40]]) crystal(p, x, y, 0, 15, 3, GEMS[x % 3]);
  glowcaps(p, [[20, 70], [30, 74], [72, 62]], v);
}, { room: 14 });
export const stonecircle = built("building.stonecircle", [4, 4], 58, [[32, 32, 10, 60]], (p, v, f) => {
  p.iso.top(0, 0, 64, 0, 64, (x, y) => {
    const [a, b] = [x - 32, y - 32];
    const d = hypot(a, b);
    if (d > 30) return 0;
    if (abs(d - 18) < 0.9 || abs(d - 9) < 0.8) return SHINE[v % 3][1];
    if (d < 18 && d > 9 && abs((((Math.atan2(b, a) / PI) * 3 + 6 + f * 0.25) % 1) - 0.5) < 0.05) return WHITE;
    return R.grass[hash(x >> 1, y >> 1, v) > 0.55 ? 3 : 2];
  });
  const gate = (i: number) => {
    const a = i * 0.785 + 0.39;
    const [x, y] = [32 + cos(a) * 25, 32 + sin(a) * 25];
    const h = 24 + (i % 3) * 5;
    p.box(round(x - 4), round(y - 3), 0, round(x + 4), round(y + 3), h, R.stone, 3, (q, u, z) => (q === "top" ? R.foliage[3] : hash(u >> 1, z >> 1, i) > 0.85 ? R.stone[2] : z > 8 && z < h - 6 && hash(u, z, i + v) > 0.88 ? MANA : 0));
  };
  for (const i of [3, 4, 5, 6]) gate(i);
  p.box(24, 24, 0, 40, 40, 6, R.stone, 3, masonry(6));
  coldfire(p, 32, 32, 6, f, 1.8, SHINE[v % 3]);
  for (const i of [2, 7, 1, 0]) gate(i);
}, { frames: 4, fps: 4 });
export const wishwell = built("building.wishwell", [2, 2], 60, [[16, 16, 14, 40]], (p, v, f) => {
  p.turn(16, 16, 0, 12, () => 12, R.stone, 2.8, (t, a) => ((floor(t * 3) + floor((a + 2) * 6)) % 3 === 0 ? R.stone[2] : 0));
  p.iso.top(12, 5, 27, 5, 27, (x, y) => (hypot(x - 16, y - 16) > 8.6 ? 0 : (round(hypot(x - 16, y - 16)) + f) % 4 < 2 ? MANA : R.water[4]));
  p.post(4, 16, 0, 38, R.wood, 2);
  sparks(p, 16, 16, 7, 13, 18, 8, f, SHINE[v % 3] as number[]);
  p.post(28, 16, 0, 38, R.wood, 2);
  p.box(3, 15, 32, 29, 17, 34, R.wood, 1);
  p.line([16, 16, 32], [16, 16, 24], R.sand[2]);
  p.turn(16, 16, 20, 25, () => 2.4, R.wood, 2.4);
  p.hipped(-1, 33, 4, 28, 37, 16, KINDS[v % 6]);
}, { frames: 4, fps: 4 });
export const eternalflame = built("building.eternalflame", [2, 2], 72, [[16, 16, 38, 64]], (p, v, f) => {
  p.turn(16, 16, 0, 4, () => 14.5, R.stone, 2.8);
  p.turn(16, 16, 4, 8, () => 11, R.stone, 3);
  p.turn(16, 16, 8, 26, (t) => 4 + abs(t - 0.5) * 3, R.plaster, 2.7, (t) => (abs(t - 0.5) < 0.05 ? GOLD : 0));
  p.turn(16, 16, 26, 34, (t) => 5 + t * 6, R.lamp, 0.9);
  coldfire(p, 16, 16, 32, f, 2.9, SHINE[v % 3]);
  for (const [i, [x, y]] of [[4, 16], [16, 4], [28, 16], [16, 28]].entries()) crystal(p, x, y, 4, 9, 1.8, GEMS[(v + i) % 3]);
}, { frames: 4, fps: 7 });
/** Model of the sky with worlds that go round a sun. */
export const orrery = built("building.orrery", [3, 3], 78, [[24, 24, 40, 56]], (p, v, f) => {
  p.turn(24, 24, 0, 6, () => 22, R.stone, 2.8, (t, a) => (t > 0.3 && t < 0.7 && floor((a + 2) * 12) % 3 === 0 ? MANA : 0));
  p.iso.top(6, 3, 45, 3, 45, (x, y) => {
    const d = hypot(x - 24, y - 24);
    return d > 20 ? 0 : abs(d - 18) < 0.8 || abs(d - 11) < 0.7 ? GOLD : hash(x, y, v) > 0.95 ? WHITE : NIGHT[1];
  });
  p.turn(24, 24, 6, 34, (t) => 3 - t * 1.4, R.lamp, 0.9);
  const world = (i: number) => {
    const a = i * 1.7 + (f / 6) * PI * 2 * (i % 2 ? 1 : -1) * 0.5;
    const r = 11 + i * 3;
    return { x: 24 + cos(a) * r, y: 24 + sin(a) * r, z: 34 + i * 3, i };
  };
  const all = [0, 1, 2, 3].map(world).sort((a, b) => a.x + a.y - b.x - b.y);
  const one = (w: (typeof all)[number]) => {
    p.line([24, 24, w.z + 2], [w.x, w.y, w.z + 2], R.lamp[1]);
    orb(p, w.x, w.y, w.z, 2.6 + (w.i % 3) * 0.8, [R.water, R.lacquer, R.foliage, R.sakura][(w.i + v) % 4], 2.6);
  };
  for (const w of all) if (w.x + w.y < 48) one(w);
  orb(p, 24, 24, 36, 6.4, SHINE[2], 1.2);
  for (const w of all) if (w.x + w.y >= 48) one(w);
}, { frames: 6, fps: 3 });
export const spiritshrine = built("building.spiritshrine", [1, 1], 44, [[0, 4, 16, 28]], (p, v, f) => {
  p.box(-7, -7, 0, 7, 7, 4, R.stone, 3, masonry(5));
  p.box(-5, -5, 4, 5, 4, 20, R.stone, 3);
  p.iso.planeY(4, -3, 4, 5, 18, (x, z) => (z > 14 && abs(x) > 17 - z ? 0 : R.bark[0]));
  coldfire(p, 0, 5, 6, f, 0.7, SHINE[v % 3]);
  p.hipped(-9, 9, -9, 9, 19, 12, KINDS[v % 6]);
  crystal(p, 0, 0, 29, 8, 1.8, GEMS[v % 3]);
}, { frames: 4, fps: 5 });
export const totem = built("building.totem", [1, 1], 62, [[0, 0, 44, 26]], (p, v) => {
  p.turn(0, 0, 0, 3, () => 6.5, R.stone, 2.8);
  const heads = [R.lacquer, R.foliage, R.water, R.wood];
  for (let i = 0; i < 3; i++) {
    const [c, z] = [heads[(i + v) % 4], 3 + i * 15];
    p.box(-5, -5, z, 5, 5, z + 14, c, 2, (q, a, b) => {
      if (q === "top") return 0;
      const [u, w] = [abs(a + 0.5), b - z];
      if (w > 8 && w < 12 && u > 1 && u < 4) return u > 2 && w < 11 ? R.bark[0] : WHITE;
      return w > 2 && w < 5 && u < 4 ? (a % 2 ? WHITE : R.bark[0]) : w === 13 || w === 0 ? R.bark[1] : 0;
    });
  }
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) p.box(s > 0 ? 5 + k : -6 - k, 0, 38 + (k >> 1), s > 0 ? 6 + k : -5 - k, 2, 44 - (k >> 2), R.lamp, k % 3 ? 1 : 0);
  crystal(p, 0, 0, 48, 10, 2.4, GEMS[v % 3]);
}, { room: 12 });
export const crystalarch = built("building.crystalarch", [4, 1], 76, [[32, 8, 50, 44], [6, 8, 20, 24], [58, 8, 20, 24]], (p, v) => {
  const gem = GEMS[v % 3];
  for (const x of [6, 58]) p.box(x - 5, 2, 0, x + 5, 14, 6, R.stone, 3, masonry(6));
  for (let i = 0; i <= 22; i++) {
    const a = PI - (i / 22) * PI;
    const [x, z] = [32 + cos(a) * 26, 6 + sin(a) * 44];
    crystal(p, x, 8, round(z), 14 + (i % 3) * 3 - abs(i - 11) * 0.3, 3, gem);
  }
  crystal(p, 32, 8, 50, 22, 4, gem);
  for (const x of [1, 63]) crystal(p, x, 10, 0, 16, 2.6, gem);
}, { room: 8 });
