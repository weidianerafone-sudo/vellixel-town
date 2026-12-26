import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { FIRE, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { masonry } from "./buildings";
import { flame } from "./decor";
import { CLOTHS, draw, shrub, type Ramp } from "./homes";
import { cap, crown, crystal, flask, GEMS, GOLD, leafRamp, MANA, ROSE, runes, stalk } from "./moon";

/** What grows, shines and stands about in the magic world: plants, lamps, ornaments and things for a garden. */

const { sin, cos, PI, hypot, abs, sqrt, max, round, floor } = Math;

export const WHITE = R.plaster[3];
/** Ramps of things that shine by themselves: blue, rose and gold. */
export const SHINE: Ramp[] = [[R.water[3], MANA, WHITE], [R.sakura[1], ROSE, WHITE], [R.lamp[0], GOLD, WHITE]];
const LEAF: Ramp[] = [R.foliage, R.water, R.sakura, R.maple];

export const orb = (p: Pen, x: number, y: number, z: number, r: number, ramp: Ramp, s = 2, paint?: (t: number, f: number) => number) =>
  p.turn(x, y, z, z + round(r * 2), (t) => r * sqrt(max(0.06, 1 - (t * 2 - 1) ** 2)), ramp, s, paint);
/** Cold fire. */
export const coldfire = (p: Pen, x: number, y: number, z: number, f: number, k = 1, ramp = SHINE[0]) => {
  const h = round((9 + [0, 2, 1, 3][f % 4]) * k);
  p.turn(x, y, z, z + h, (t) => (t < 0.3 ? 2 + t * 5 : 3.6 * (1 - t) ** 0.8 * 1.3 + 0.3) * k, ramp, 1, (t, a) => (t < 0.45 && abs(a) < 0.5 ? ramp[2] : 0));
};
/** Thin stem that bends towards `dx`. Returns where it ends. */
const stem = (p: Pen, x: number, y: number, h: number, dx: number, slot: number): [number, number, number] => {
  for (let i = 0; i <= h; i++) p.dot(x + dx * (i / h) ** 2, y - dx * (i / h) ** 2, i, slot);
  return [x + dx, y - dx, h];
};
/** Bits of light in the air. */
export const sparks = (p: Pen, x: number, y: number, r: number, z: number, h: number, n: number, f: number, slots: number[] = [MANA, WHITE]) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + f * 0.4;
    p.dot(x + cos(a) * r * hash(i, 3, 7), y + sin(a) * r * hash(i, 5, 7), z + ((hash(i, 9, 7) * h + f * 2) % h), slots[i % slots.length]);
  }
};
const rock = (p: Pen, x: number, y: number, z: number, r: number, h: number, seed: number) =>
  p.turn(x, y, z, z + h, (t) => r * (1 - t * 0.5) * (0.9 + hash(round(t * 4), seed, 3) * 0.2), R.stone, 2.5, (t, f) => (t > 0.72 ? R.foliage[f < 0 ? 4 : 3] : 0));

// Trees

const plant = (key: string, height: number, lamps: [number, number, number, number][], fn: (p: Pen, v: number, f: number) => void, more: { frames?: number; fps?: number; room?: number } = {}) =>
  (v: number): Sprite => draw(key, [1, 1], height, false, lamps, (p, f) => fn(p, v, f), more);

/** Bends its long shining branches to the ground. */
export const spiritTree = plant("tree.spirit", 72, [[0, 0, 40, 34]], (p, v) => {
  p.turn(0, 0, 0, 44, (t) => 3 - t * 1.4 + (1 - t) ** 6 * 2.4, R.stone, 2.4);
  const ramp = [R.water, R.sakura, R.foliage][v % 3];
  crown(p, 0, 0, 38, 12, ramp, v + 2);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * PI * 2 + v;
    const long = 18 + hash(i, v, 4) * 16;
    for (let k = 0; k < long; k++) p.dot(cos(a) * (12 + k * 0.05), sin(a) * (12 + k * 0.05), 48 - k, k > long - 3 ? SHINE[v % 2][1] : k % 5 === 0 ? ramp[4] : ramp[k % 3 ? 2 : 3]);
  }
}, { room: 16 });

export const crystalTree = plant("tree.crystal", 74, [[0, 0, 40, 34]], (p, v) => {
  const gem = GEMS[v % 3];
  p.turn(0, 0, 0, 26, (t) => 3 - t + (1 - t) ** 5 * 2, R.bark, 2);
  for (const [x, y, z, h, r] of [[-7, -3, 20, 22, 3], [6, -6, 22, 24, 3.2], [0, 0, 24, 40, 4.6], [-4, 6, 19, 24, 3], [7, 3, 18, 20, 2.6]]) {
    p.line([0, 0, 20], [x, y, z + 2], R.bark[2]);
    crystal(p, x, y, z, h, r, gem);
  }
}, { room: 12 });

/** Bears lanterns where others bear fruit. */
export const lanternTree = plant("tree.lantern", 64, [[-8, 4, 22, 24], [8, -2, 24, 24], [2, 8, 18, 22]], (p, v) => {
  p.turn(0, 0, 0, 28, (t) => 2.6 - t + (1 - t) ** 5 * 2, R.bark, 2.3);
  crown(p, 0, 0, 24, 14, LEAF[v % 4], v + 5);
  for (const [i, [x, y, z]] of [[-9, 4, 19], [9, -2, 21], [2, 9, 14], [-3, 11, 23], [10, 6, 15]].entries()) {
    p.line([x, y, z + 6], [x, y, z + 11], R.bark[1]);
    p.turn(x, y, z, z + 7, (t) => (t < 0.15 || t > 0.85 ? 1.2 : 2.3), PAPER_LIT, 1.4, (t) => (t < 0.15 || t > 0.85 ? R.bark[0] : i % 2 ? [R.lacquer[3], GOLD, MANA][v % 3] : 0));
  }
}, { room: 14 });

/** Its leaves burn and never burn down. */
export const emberTree = plant("tree.ember", 74, [[0, 0, 40, 46]], (p, v, f) => {
  p.turn(0, 0, 0, 34, (t) => 2.8 - t * 1.3 + (1 - t) ** 5 * 2, R.bark, 1.6, (t, a) => (hash(round(a * 4), round(t * 9), v) > 0.8 ? FIRE[0] : 0));
  for (const [x, y, z, k] of [[-7, -2, 24, 1.3], [7, -4, 26, 1.4], [0, 0, 34, 2.1], [-5, 6, 26, 1.4], [6, 5, 22, 1.2]]) {
    p.line([0, 0, 20], [x, y, z + 2], R.bark[1]);
    if (v % 2) coldfire(p, x, y, z, f + round(x + 9), k * 1.25);
    else flame(p, x, y, z, (f + round(x + 9)) % 4, k);
  }
}, { frames: 4, fps: 6, room: 14 });

export const giantcap = plant("tree.giantcap", 66, [[0, 0, 26, 26]], (p, v) => {
  const ramp = [R.lacquer, R.water, R.sakura, [R.wood[0], R.wood[1], R.lamp[0], R.lamp[1], R.lamp[2]]][v % 4];
  const h = 30 + (v % 3) * 5;
  stalk(p, 0, 0, 0, h, 4);
  p.turn(0, 0, h * 0.62, h * 0.62 + 3, () => 5.4, R.plaster, 2.4);
  cap(p, 0, 0, h, 15, 14, ramp, v);
  stalk(p, 7, 5, 0, 9, 1.8);
  cap(p, 7, 5, 9, 5, 5, ramp, v + 3);
}, { room: 14 });

/** Trunk that winds up like a spring. */
export const coilTree = plant("tree.coil", 70, [[0, 0, 56, 26]], (p, v) => {
  for (let i = 0; i < 130; i++) {
    const t = i / 130;
    const a = t * PI * 8 + v;
    const r = 7 * (1 - t * 0.7);
    p.turn(cos(a) * r, sin(a) * r, round(t * 46), round(t * 46) + 4, () => 2.4 - t * 1.1, R.bark, 2.4);
  }
  crown(p, 0, 0, 44, 8, LEAF[(v + 1) % 4], v);
  sparks(p, 0, 0, 13, 36, 26, 10, v, SHINE[v % 3] as number[]);
}, { room: 12 });

export const frostTree = plant("tree.frost", 72, [], (p, v) => {
  p.turn(0, 0, 0, 14, () => 2, R.tile, 2.4);
  const ice: Ramp = [R.tile[2], R.tile[3], R.tile[4], MANA, WHITE];
  for (let i = 0; i < 5; i++) {
    const r = 13 - i * 2.4;
    p.turn(0, 0, 9 + i * 10, 23 + i * 10, (t) => r * (1 - t) ** 0.8 + 0.6, ice, 2.2, (t, f) => (t < 0.1 ? WHITE : hash(round(f * 7), round(t * 7) + i * 9, v) > 0.8 ? WHITE : 0));
    for (let k = 0; k < 7; k++) p.dot(cos(k + v) * r, sin(k + v) * r, 7 + i * 10, MANA);
  }
}, { room: 10 });

export const starTree = plant("tree.star", 74, [[0, 0, 44, 36]], (p, v) => {
  p.turn(0, 0, 0, 30, (t) => 2.6 - t * 1.1 + (1 - t) ** 5 * 2, R.tile, 1.6);
  crown(p, 0, 0, 26, 14, [[R.tile[0], R.tile[0], R.tile[1], R.tile[2], R.tile[3]], R.water, R.sakura][v % 3], v + 1);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + v;
    const [x, y, z] = [cos(a) * 12 + 1, sin(a) * 9 + 4, 30 + hash(i, v, 6) * 24];
    for (const [a1, b1] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) p.dot(x + a1 * 0.5, y - a1 * 0.5, z + b1, a1 || b1 ? GOLD : WHITE);
  }
}, { room: 14 });

// Flowers and herbs

export const moonflower = plant("nature.moonflower", 26, [[0, 0, 14, 22]], (p, v) => {
  for (const [i, [x, y, h]] of [[-4, -3, 17], [4, -2, 13], [-1, 4, 10], [5, 5, 8]].entries()) {
    const at = stem(p, x, y, h, i % 2 ? 1.5 : -1.5, R.foliage[3]);
    p.dot(x + 1, y, h * 0.4, R.foliage[4]);
    const s = SHINE[(v + (i >> 1)) % 3];
    p.turn(at[0], at[1], at[2], at[2] + 4, (t) => 1 + t * 2.6, [s[0], s[1], s[1]], 1.2, (t, f) => (t > 0.8 && abs(f) < 0.4 ? WHITE : 0));
  }
});
export const starbloom = plant("nature.starbloom", 22, [], (p, v) => {
  for (let i = 0; i < 6; i++) {
    const [x, y] = [-5 + ((i * 7) % 11), -5 + ((i * 5) % 12)];
    const h = 6 + floor(hash(i, v, 2) * 7);
    const [a, b, c] = stem(p, x, y, h, 0, R.foliage[2 + (i % 2)]);
    const [sx, sy] = p.at(a, b, c);
    const s = SHINE[(v + i) % 3];
    for (const [dx, dy] of [[0, -2], [-2, 0], [2, 0], [-1, 1], [1, 1], [0, -1], [-1, 0], [1, 0]]) p.c.set(sx + dx, sy + dy, s[1]);
    p.c.set(sx, sy, WHITE);
  }
});
export const glowbell = plant("nature.glowbell", 26, [[0, 0, 12, 18]], (p, v) => {
  for (const [x, y, h, d] of [[-3, -3, 20, -4], [3, 0, 16, 4], [-1, 5, 12, -3]]) {
    stem(p, x, y, h, d, R.foliage[3]);
    for (let i = 0; i < 3; i++) p.turn(x + d * (1 - i * 0.3), y - d * (1 - i * 0.3), h - 4 - i * 4, h - i * 4, (t) => 2.4 - t * 1.6, [R.tile[1], [MANA, ROSE, R.tile[4]][v % 3], WHITE], 1.2);
  }
});
export const curlfern = plant("nature.curlfern", 24, [], (p, v) => {
  const ramp = [R.foliage, R.water, R.sakura][v % 3];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + v;
    const h = 11 + hash(i, v, 8) * 8;
    for (let k = 0; k < 30; k++) {
      const t = k / 30;
      const coil = t > 0.6 ? (t - 0.6) * 13 : 0;
      const r = 5 * t + (t > 0.6 ? sin(coil) * 2.2 : 0);
      const z = t > 0.6 ? h * 0.8 + 2.4 - cos(coil) * 2.4 * (1.3 - t) * 1.6 : h * (t / 0.6) * 0.8;
      p.dot(cos(a) * r, sin(a) * r, z, ramp[k > 26 ? 4 : 3]);
      p.dot(cos(a) * r, sin(a) * r, z - 1, ramp[2]);
      if (k % 4 === 0 && t < 0.6) p.dot(cos(a) * r + 1, sin(a) * r - 1, z, ramp[4]);
    }
  }
});
/** Plant with a mouth that snaps at flies. */
export const snapper = plant("nature.snapper", 32, [], (p, v, f) => {
  for (const [x, y] of [[-5, 1], [5, 2], [0, 6]]) shrub(p, x, y, 3, R.foliage);
  p.turn(0, 0, 0, 14, () => 1.2, R.foliage, 2.6);
  const ramp = [R.lacquer, R.sakura, R.tile][v % 3];
  const gap = [0, 1, 3, 1][f];
  p.turn(0, 0, 13, 18, (t) => 2 + t * 5, ramp, 2.2);
  p.turn(0, 0, 18, 18 + gap, () => 5.4, [R.bark[0], R.bark[0], R.bark[0]], 1);
  p.turn(0, 0, 18 + gap, 26 + gap, (t) => 7 * sqrt(max(0.05, 1 - t * t)), ramp, 2.4, (t, a) => (t > 0.3 && hash(round(a * 4), round(t * 5), v) > 0.72 ? WHITE : 0));
  const [sx, sy] = p.at(0, 0, 18);
  for (let i = -6; i <= 6; i += 2) (p.c.set(sx + i, sy + 2 - abs(i >> 2), WHITE), p.c.set(sx + i, sy + 1 - gap - abs(i >> 2), WHITE));
}, { frames: 4, fps: 3 });
export const puffball = plant("nature.puffball", 20, [], (p, v, f) => {
  for (const [i, [x, y, r]] of [[-3, -3, 5], [5, 0, 3.6], [-1, 6, 2.8]].entries()) orb(p, x, y, 0, r + (f && !i ? 0.4 : 0), [R.plaster, R.sakura, R.sand][v % 3], 2.6, (t, a) => (hash(round(a * 5), round(t * 5), i) > 0.84 ? R.wood[2] : 0));
  sparks(p, 0, 0, 9, 9, 10, 6, f, [WHITE, R.plaster[2]]);
}, { frames: 4, fps: 2 });
export const coralbush = plant("nature.coralbush", 24, [], (p, v) => {
  const ramp = [R.lacquer, R.sakura, R.water][v % 3];
  const grow = (x: number, y: number, z: number, a: number, long: number, deep: number) => {
    for (let k = 0; k < long; k++) p.turn(x + cos(a) * k * 0.5, y + sin(a) * k * 0.5, round(z + k), round(z + k) + 2, () => 1.3 - deep * 0.25, ramp, 2.4);
    const [nx, ny, nz] = [x + cos(a) * long * 0.5, y + sin(a) * long * 0.5, z + long];
    if (deep < 2) for (const d of [-0.9, 0.8]) grow(nx, ny, nz, a + d, long * 0.75, deep + 1);
    else p.dot(nx, ny, nz + 2, SHINE[v % 3][1]);
  };
  for (let i = 0; i < 4; i++) grow(0, 0, 0, i * 1.6 + v, 7, 0);
});
/** Leaf and flower that lie on water and shine. */
export const manalily = plant("nature.manalily", 14, [[0, 0, 6, 26]], (p, v) => {
  for (const [x, y, r] of [[-3, -2, 5], [4, 3, 4]]) p.iso.top(1, -10, 10, -10, 10, (a, b) => {
    const [dx, dy] = [a + 0.5 - x, b + 0.5 - y];
    const d = hypot(dx, dy);
    return d > r || (dx > 0 && abs(dy) < dx * 0.35) ? 0 : d > r - 1 ? MANA : R.foliage[(a + b) % 4 ? 3 : 2];
  });
  p.turn(-3, -2, 1, 7, (t) => 1.4 + t * 2.6, SHINE[v % 3], 1.2, (t, f) => (floor((f + 2) * 4) % 2 && t > 0.6 ? WHITE : 0));
});
export const geode = plant("nature.geode", 22, [[0, 0, 8, 20]], (p, v) => {
  const gem = GEMS[v % 3];
  p.turn(0, 0, 0, 14, (t) => 8 * sqrt(max(0.05, 1 - t * t * 0.9)), R.stone, 2.5, (t, f) => {
    const d = hypot((f + 0.15) * 1.4, (t - 0.42) * 2);
    return d < 0.5 ? gem[hash(round(f * 8), round(t * 9), v) > 0.5 ? 3 : 2] : d < 0.66 ? WHITE : 0;
  });
  crystal(p, 6, 6, 0, 8, 1.8, gem);
  crystal(p, -7, 5, 0, 6, 1.5, gem);
});
/** A piece of land that forgot to fall. */
export const floatrock = plant("nature.floatrock", 44, [], (p, v, f) => {
  const up = 13 + [0, 1, 2, 1][f];
  p.turn(0, 0, up, up + 13, (t) => 1.5 + t * 7, R.stone, 2, (t, a) => (hash(round(a * 5), round(t * 4), v) > 0.75 ? R.stone[1] : 0));
  p.turn(0, 0, up + 13, up + 16, (t) => 8.6 - t, R.grass, 3);
  if (v % 3 === 0) crystal(p, 0, 0, up + 15, 12, 2.6, GEMS[0]);
  else if (v % 3 === 1) shrub(p, 0, 0, 5, R.sakura, up + 15);
  else cap(p, 0, 0, up + 19, 6, 6, R.lacquer, v);
  for (const [a, b] of [[7, 5], [-6, 6], [3, -8]]) p.box(a, b, up - 3 + (a & 3), a + 2, b + 2, up - 1 + (a & 3), R.stone, 2);
}, { frames: 4, fps: 2 });
export const manaspring = plant("nature.manaspring", 26, [[0, 0, 6, 30]], (p, v, f) => {
  for (let i = 0; i < 9; i++) rock(p, cos(i * 0.7) * 7, sin(i * 0.7) * 7, 0, 2.6, 4 + (i % 3), i + v);
  p.iso.top(3, -6, 6, -6, 6, (x, y) => (hypot(x, y) > 5.6 ? 0 : (round(hypot(x, y)) + f) % 4 < 2 ? MANA : R.water[4]));
  for (let i = 0; i < 6; i++) p.dot(sin(i * 2 + f) * 3, cos(i * 3) * 3, 4 + ((i * 5 + f * 4) % 18), i % 2 ? MANA : WHITE);
}, { frames: 4, fps: 6 });

// Lamps

type Turned = (v: number, mirror: boolean) => Sprite;
const thing = (key: string, height: number, lamps: [number, number, number, number][], fn: (p: Pen, f: number, v: number) => void, more: { frames?: number; fps?: number; room?: number; size?: [number, number] } = {}): Turned =>
  (v, mirror) => draw(key, more.size ?? [1, 1], height, mirror, lamps, (p, f) => fn(p, f, v), { frames: more.frames, fps: more.fps, room: more.room });

export const crystalLamp = thing("light.crystal", 40, [[0, 0, 26, 42]], (p, _f, v) => {
  p.box(-4, -4, 0, 4, 4, 3, R.stone, 3);
  p.post(0, 0, 3, 18, R.tile, 2);
  p.turn(0, 0, 17, 20, (t) => 1.5 + t * 3, R.tile, 2.6);
  crystal(p, 0, 0, 19, 17, 3.4, GEMS[v % 3]);
});
export const capLamp = thing("light.cap", 32, [[0, 0, 18, 42]], (p, _f, v) => {
  stalk(p, 0, 0, 0, 17, 1.8);
  p.turn(0, 0, 15, 17, () => 6, [WHITE, WHITE, WHITE], 1);
  p.turn(0, 0, 17, 25, (t) => 7.6 * sqrt(max(0.03, 1 - t * t)), SHINE[(v + 1) % 3], 1, (t, f) => (hash(round(f * 4), round(t * 4), v) > 0.75 ? WHITE : 0));
});
export const fireflyJar = thing("light.jar", 28, [[0, 0, 12, 40]], (p, f) => {
  p.turn(0, 0, 0, 5, () => 5, R.bark, 2.4, (t) => (t > 0.8 ? R.wood[2] : 0));
  p.turn(0, 0, 5, 18, (t) => (t > 0.85 ? 3 : 4.6), R.water, 3.4, (t, a) => (abs(a + 0.4) < 0.08 && t < 0.8 ? WHITE : 0));
  p.turn(0, 0, 18, 21, () => 3.4, R.wood, 2.4);
  const [x, y] = p.at(0, 0, 11);
  for (let i = 0; i < 6; i++) {
    const [a, b] = [round(sin(i * 2.3 + f * 1.1) * 3), round(cos(i * 1.7 + f * 0.9) * 4)];
    p.c.set(x + a, y + b, R.lamp[2]);
    p.c.set(x + a + 1, y + b, GOLD);
  }
}, { frames: 4, fps: 3 });
export const floatOrb = thing("light.orb", 42, [[0, 0, 26, 52]], (p, f, v) => {
  p.turn(0, 0, 0, 4, () => 5, R.stone, 2.6, (t, a) => (t > 0.3 && t < 0.7 && floor((a + 2) * 6) % 2 ? MANA : 0));
  const up = 20 + [0, 1, 2, 1][f];
  orb(p, 0, 0, up, 5.4, SHINE[v % 3], 1.1);
  for (let i = 0; i < 22; i++) p.dot(cos(i * 0.286) * 8, sin(i * 0.286) * 8, up + 5 + sin(i * 0.286) * 2, (i + f * 3) % 11 < 3 ? WHITE : R.lamp[1]);
}, { frames: 4, fps: 3 });
export const starPost = thing("light.star", 48, [[0, 0, 38, 46]], (p, f, v) => {
  p.turn(0, 0, 0, 3, () => 3.4, R.stone, 3);
  p.post(0, 0, 3, 30, R.tile, 1);
  const [x, y] = p.at(0, 0, 38);
  const s = SHINE[(v + 2) % 3];
  for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) {
    const t = Math.atan2(a, -b);
    const edge = 3.2 + 4.8 * abs(((t / (PI * 2)) * 5 + 10.5) % 1 - 0.5) * 2 * 0.9;
    const far = hypot(a, b);
    // Five points: the rim is far out in the middle of each fifth.
    const five = 8 - (edge - 3.2);
    if (far < five) p.c.set(x + a, y + b, far < five - 3 ? (f ? WHITE : s[1]) : a + b < 0 ? s[1] : s[0]);
  }
  p.cast(-4, -4, 30, 4, 4, 46);
}, { frames: 2, fps: 1.5 });
export const brazier = thing("light.brazier", 38, [[0, 0, 20, 50]], (p, f, v) => {
  for (const [x, y] of [[-4, 1], [4, 1], [0, -4]]) p.line([x * 1.4, y * 1.4, 0], [x * 0.5, y * 0.5, 13], R.tile[1]);
  p.turn(0, 0, 10, 16, (t) => 2.5 + t * 4, R.tile, 2.2, (t, a) => (t > 0.5 && floor((a + 2) * 5) % 2 ? MANA : 0));
  coldfire(p, 0, 0, 15, f, 1.6, SHINE[v % 2]);
}, { frames: 4, fps: 7 });
export const wispCage = thing("light.cage", 42, [[5, -5, 20, 44]], (p, f, v) => {
  p.turn(0, 0, 0, 3, () => 3, R.stone, 3);
  p.post(0, 0, 3, 36, R.bark, 2);
  p.line([0, 0, 36], [6, -6, 34], R.bark[2]);
  p.line([0, 0, 35], [6, -6, 33], R.bark[1]);
  p.line([6, -6, 33], [6, -6, 28], R.stone[1]);
  coldfire(p, 6, -6, 15, f, 0.8, SHINE[v % 3]);
  p.turn(6, -6, 13, 15, () => 4, R.tile, 2);
  const [x, y] = p.at(6, -6, 15);
  for (const a of [-5, -2, 1, 4]) for (let k = 0; k < 12; k++) if (abs(a) < 5 || k < 9) p.c.set(x + a, y - k, R.tile[1]);
  p.turn(6, -6, 26, 30, (t) => 4.4 * (1 - t) + 0.6, R.tile, 2.2);
}, { frames: 4, fps: 5 });
export const candles = thing("light.candles", 40, [[0, 0, 20, 40]], (p, f, v) => {
  for (const [i, [x, y, z]] of [[-6, -4, 18], [4, -6, 25], [0, 1, 12], [-5, 6, 24], [7, 4, 16]].entries()) {
    const up = z + [0, 1, 1, 0][(f + i) % 4];
    p.turn(x, y, up, up + 6, () => 1.6, R.plaster, 2.8);
    p.dot(x, y, up + 7, v % 2 ? MANA : FIRE[1]);
    p.dot(x, y, up + 8, v % 2 ? WHITE : FIRE[2]);
    p.dot(x, y, up + 9, v % 2 ? MANA : FIRE[1]);
  }
  p.iso.top(0, -7, 7, -7, 7, (x, y) => (abs(hypot(x, y) - 6) < 0.7 ? GOLD : 0));
}, { frames: 4, fps: 3 });
export const crescent = thing("light.crescent", 52, [[0, 0, 38, 54]], (p, _f, v) => {
  p.box(-4, -4, 0, 4, 4, 4, R.stone, 3);
  p.post(0, 0, 4, 28, R.tile, 2);
  const [x, y] = p.at(0, 0, 37);
  const s = SHINE[(v + 2) % 3];
  for (let b = -10; b <= 10; b++) for (let a = -10; a <= 10; a++) {
    if (hypot(a, b) > 9.4 || hypot(a - 4.4, b + 2) < 7.6) continue;
    p.c.set(x + a, y + b, hypot(a, b) > 8 ? s[0] : a < -6 ? WHITE : s[1]);
  }
  p.c.set(x + 4, y - 2, WHITE);
  p.line([0, 0, 28], [0, 0, 29], R.tile[3]);
  p.cast(-5, -5, 28, 5, 5, 46);
});
export const glowvine = thing("light.vine", 40, [[14, 8, 24, 30], [32, 8, 20, 30], [50, 8, 24, 30]], (p, _f, v) => {
  for (const x of [2, 62]) {
    p.turn(x, 8, 0, 34, (t) => 1.8 - t * 0.5, R.bark, 2.4);
    shrub(p, x, 8, 4, LEAF[v % 4], 31);
  }
  for (let x = 3; x < 62; x++) {
    const z = 33 - sin(((x - 2) / 60) * PI) * 10;
    p.dot(x, 8, z, R.foliage[3]);
    p.dot(x, 8, z - 1, R.foliage[2]);
    if (x % 3 === 0) p.dot(x, 9, z + 1, R.foliage[4]);
    if (x % 8 === 4) p.turn(x, 8, round(z) - 7, round(z) - 1, (t) => 2.4 - t * 1.8, SHINE[(x >> 3) % 3], 1.2);
  }
}, { size: [4, 1] });
/** Glass ball that drifts on the water. */
export const waterOrb = thing("light.waterorb", 20, [[0, 0, 8, 40]], (p, f, v) => {
  p.iso.top(1, -8, 8, -8, 8, (x, y) => (abs(hypot(x, y) - 6 - (f % 2)) < 0.8 ? R.water[5] : 0));
  p.turn(0, 0, 0, 3, (t) => 3 + t * 2, R.foliage, 3);
  orb(p, 0, 0, 3 + (f % 2), 4.6, SHINE[v % 3], 1.2);
}, { frames: 2, fps: 1.5 });

// Ornaments

export const cauldron = thing("decor.cauldron", 38, [[0, 0, 14, 28]], (p, f, v) => {
  for (const [x, y] of [[-6, 3], [6, 3], [0, -6]]) p.box(x - 1, y - 1, 0, x + 1, y + 1, 5, R.tile, 1);
  for (let i = 0; i < 3; i++) flame(p, -3 + i * 3, 3 - i, 0, (f + i) % 4, 0.45);
  p.turn(0, 0, 4, 16, (t) => 7.6 * sqrt(max(0.1, 1 - (t * 1.6 - 0.8) ** 2)), R.tile, 1.4);
  p.turn(0, 0, 16, 18, () => 6.8, R.tile, 2.2);
  const s = SHINE[v % 3];
  p.iso.top(18, -6, 6, -6, 6, (x, y) => (hypot(x + 0.5, y + 0.5) > 5.2 ? 0 : hash(x + f, y, 4) > 0.75 ? s[2] : s[1]));
  for (let i = 0; i < 5; i++) p.dot(sin(i * 2.1) * 3, cos(i * 2.1) * 3, 19 + ((i * 5 + f * 3) % 16), s[i % 2 ? 1 : 2]);
}, { frames: 4, fps: 5 });
export const spellbook = thing("decor.spellbook", 32, [[0, 0, 20, 26]], (p, f, v) => {
  p.box(-5, -5, 0, 5, 5, 3, R.stone, 3);
  p.box(-3, -3, 3, 3, 3, 13, R.stone, 3, runes(5, v));
  p.box(-5, -5, 13, 5, 5, 15, R.stone, 3);
  p.box(-8, -5, 16, 8, 5, 17, [R.lacquer, R.tile, R.foliage][v % 3], 2);
  p.box(-7, -4, 17, 7, 4, 19, R.plaster, 2, (q, a, b) => (q === "top" ? (abs(a) < 1 ? R.stone[2] : (b + 9) % 2 && a % 5 ? R.plaster[1] : 0) : 0));
  sparks(p, 0, 0, 7, 19, 11, 6, f, [GOLD, MANA]);
}, { frames: 4, fps: 3 });
export const crystalBall = thing("decor.crystalball", 32, [[0, 0, 18, 30]], (p, f, v) => {
  p.turn(0, 0, 0, 10, (t) => 7 - t * 1.6, CLOTHS[(v * 2 + 1) % 7], 2.2, (t, a) => (t < 0.12 ? GOLD : floor((a + 2) * 5) % 3 === 0 ? CLOTHS[(v * 2 + 1) % 7][1] : 0));
  p.turn(0, 0, 10, 13, (t) => 3.6 - t, R.lamp, 1.2);
  orb(p, 0, 0, 13, 5.2, [R.tile[1], R.water[3], R.water[4], MANA], 1.8, (t, a) => (abs(sin(a * 4 + t * 6 + f * 1.6)) < 0.22 ? SHINE[v % 3][1] : hypot(a + 0.4, t - 0.72) < 0.18 ? WHITE : 0));
}, { frames: 4, fps: 3 });
export const brooms = thing("decor.brooms", 34, [], (p) => {
  for (const x of [-7, 6]) p.post(x, 0, 0, 18, R.bark, 2);
  p.box(-8, 0, 15, 8, 1, 17, R.wood, 2);
  for (const [i, x] of [-5, 0, 4].entries()) {
    p.line([x, 2, 10], [x + 1, 0, 30 - i * 2], R.wood[3]);
    p.line([x + 1, 2, 10], [x + 2, 0, 30 - i * 2], R.wood[1]);
    p.turn(x, 3, 0, 10, (t) => 2.6 - t * 1.4, R.sand, 2, (t, f) => (abs(t - 0.75) < 0.08 ? [R.lacquer[2], MANA, GOLD][i] : floor((f + 2) * 5) % 2 ? R.sand[1] : 0));
  }
});
export const potionShelf = thing("decor.potionshelf", 38, [[16, 10, 18, 26]], (p, _f, v) => {
  p.box(2, 3, 0, 30, 6, 30, R.bark, 2);
  for (const z of [0, 10, 20]) p.box(2, 6, z, 30, 11, z + 2, R.wood, 2);
  for (const x of [2, 28]) p.box(x, 6, 0, x + 2, 11, 30, R.wood, 1);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    if (hash(i, j, v) > 0.85) crystal(p, 7 + i * 6, 9, 2 + j * 10, 6, 1.5, GEMS[(i + v) % 3]);
    else flask(p, 7 + i * 6, 9, 2 + j * 10, i + j * 2 + v);
  }
  p.box(1, 2, 30, 31, 12, 32, R.bark, 3);
  flask(p, 12, 7, 32, v);
}, { size: [2, 1] });
export const chest = thing("decor.chest", 26, [[0, 0, 12, 24]], (p, f, v) => {
  p.box(-7, -5, 0, 7, 5, 8, R.wood, 1, (q, a, z) => (q !== "top" && (z > 6 || z < 1 || abs(a) > 5) ? GOLD : 0));
  p.iso.top(8, -6, 6, -4, 4, (x, y) => (hash(x, y, v) > 0.7 ? WHITE : hash(x, y, v + 2) > 0.55 ? GOLD : R.lamp[0]));
  crystal(p, 3, 0, 8, 6, 1.5, GEMS[v % 3]);
  crystal(p, -3, 1, 8, 4, 1.2, GEMS[(v + 1) % 3]);
  p.field(-7, 7, -9, -4, (_x, y) => 11 + (y + 9) * 1.3, 4, (x, _y, d) => (d > 2 || abs(x) > 5 ? GOLD : R.wood[2]));
  p.box(-1, 5, 4, 2, 6, 7, R.lamp, 1);
  sparks(p, 0, 0, 6, 11, 11, 5, f, [WHITE, GOLD]);
}, { frames: 4, fps: 3 });
export const runestone = thing("decor.runestone", 38, [[0, 0, 18, 26]], (p, f, v) => {
  const ink = [MANA, ROSE, GOLD][v % 3];
  p.box(-7, -5, 0, 7, 5, 3, R.stone, 2, masonry(5));
  for (let z = 3; z < 31; z++) {
    const k = z > 24 ? (z - 24) * 0.7 : 0;
    p.box(round(-5 + k), -3, z, round(5 - k * 0.6), 3, z + 1, R.stone, 3, (q, a) => (q !== "top" && z > 6 && z < 25 && abs(a) < 4 && z % 6 < 4 && hash(a >> 1, floor(z / 6) * 7 + (z % 6 >> 1), v) > 0.5 ? (floor(z / 6) === f + 1 ? WHITE : ink) : 0));
  }
  shrub(p, 7, 5, 2.4, R.foliage);
}, { frames: 4, fps: 2 });
export const swordstone = thing("decor.swordstone", 36, [[0, 0, 22, 22]], (p, f) => {
  rock(p, 0, 0, 0, 8.5, 9, 4);
  p.box(-1, 0, 8, 1, 1, 24, R.tile, 4, (q, _a, z) => (q !== "top" && z === 9 + f * 5 ? WHITE : 0));
  p.box(-4, 0, 23, 4, 1, 25, R.lamp, 1);
  p.box(-1, 0, 25, 1, 1, 30, R.lacquer, 2);
  orb(p, 0, 0, 30, 1.4, SHINE[2], 1.4);
}, { frames: 4, fps: 3 });
export const carpet = thing("decor.carpet", 36, [], (p, f, v) => {
  const c = CLOTHS[(v * 2 + 1) % 7];
  p.cast(1, 1, 14, 31, 15, 16);
  p.field(1, 31, 1, 15, (x, y) => 16 + sin(x * 0.35 + f * 1.57) * 1.7 + (y > 12 ? 0 : 0), 2, (x, y, d) => {
    if (d) return c[0];
    const rim = Math.min(x - 1, 30 - x, y - 1, 14 - y);
    return rim < 1 ? GOLD : rim < 3 ? c[1] : abs(abs(x - 16) + abs(y - 8) - 4) < 1 ? GOLD : (abs(x - 16) + abs(y - 8)) % 7 === 0 ? WHITE : c[2];
  });
  for (const [x, y] of [[1, 14], [30, 14], [30, 1]]) for (let k = 0; k < 4; k++) p.dot(x, y, 14 + sin(x * 0.35 + f * 1.57) * 1.7 - k, GOLD);
}, { size: [2, 1], frames: 4, fps: 4 });
export const mageBanner = thing("decor.magebanner", 52, [], (p, f, v) => {
  const c = [R.tile, R.lacquer, R.water, R.foliage][v % 4];
  p.box(-3, -3, 0, 3, 3, 3, R.stone, 3);
  p.post(0, 0, 3, 46, R.tile, 2);
  p.box(-7, 0, 42, 8, 1, 44, R.lamp, 1);
  crystal(p, 0, 0, 45, 7, 1.7, GEMS[v % 3]);
  for (let x = -6; x < 7; x++) for (let z = 12; z < 42; z++) {
    const low = 13 + abs(x) * 0.9;
    if (z < low) continue;
    const q = hypot(x, z - 29);
    const ink = q < 5 && hypot(x - 2, z - 30) > 3.6 ? GOLD : abs(x) === 6 || z < low + 1.2 ? GOLD : z % 5 === 0 && abs(x) < 2 && z < 22 ? WHITE : c[x < -3 ? 3 : x < 3 ? 2 : 1];
    p.dot(x, 1, z + round(sin(z * 0.3 + f * 1.5) * f * 0.35), ink);
  }
}, { frames: 4 });
export const mirror = thing("decor.mirror", 42, [[0, 1, 20, 24]], (p, f, v) => {
  p.box(-7, -3, 0, 7, 4, 3, R.wood, 1);
  p.cast(-7, -1, 3, 7, 1, 36);
  p.iso.planeY(1, -9, 10, 3, 38, (x, z) => {
    const d = hypot(x / 8, (z - 20) / 16);
    if (d > 1) return 0;
    if (d > 0.8) return x + (z - 20) * 0.5 < 0 ? [GOLD, R.tile[3], R.wood[3]][v % 3] : [R.lamp[0], R.tile[2], R.wood[2]][v % 3];
    const s = (x * 2 + z + f * 5) % 20;
    return s < 3 ? WHITE : s < 5 ? MANA : z > 22 ? R.water[4] : R.water[3];
  });
  orb(p, 0, 1, 34, 2, SHINE[(v + 1) % 3], 1.2);
}, { frames: 4, fps: 3 });
export const hourglass = thing("decor.hourglass", 38, [], (p, f, v) => {
  p.turn(0, 0, 0, 3, () => 7, R.wood, 2.4);
  const s = SHINE[(v + 2) % 3];
  p.turn(0, 0, 3, 29, (t) => 1.2 + 4.8 * abs(t * 2 - 1) ** 0.7, R.water, 3.6, (t, a) => {
    if ((t < 0.3 && t > 0.02) || (t > 0.55 && t < 0.78)) return a > 0.4 ? s[0] : s[1];
    return abs(a) < 0.15 && t < 0.55 && round(t * 26 + f) % 3 ? s[1] : abs(a + 0.6) < 0.12 ? WHITE : 0;
  });
  p.turn(0, 0, 29, 32, () => 7, R.wood, 2.6);
  for (const [x, y] of [[-5, 5], [5, 5]]) p.line([x, y, 2], [x, y, 30], R.lamp[1]);
}, { frames: 3, fps: 4 });
export const dragonEgg = thing("decor.dragonegg", 30, [[0, 0, 12, 20]], (p, f, v) => {
  for (let i = 0; i < 16; i++) p.line([cos(i) * 8, sin(i) * 8, 2 + (i % 3)], [cos(i + 1.3) * 7.4, sin(i + 1.3) * 7.4, 4 - (i % 3)], R.wood[i % 4]);
  const ramp = [R.lacquer, R.water, R.foliage, R.tile][v % 4];
  p.turn(0, 0, 2, 22, (t) => 7 * sin(PI * (0.12 + t * 0.86)) ** 0.7 * (1 - t * 0.25), ramp, 2.2, (t, a) => {
    const [u, w] = [a * 4 + (round(t * 7) % 2) * 0.5, t * 7];
    return abs(u - round(u)) > 0.4 || w - floor(w) < 0.2 ? ramp[1] : f && abs(t - 0.6 + a * 0.2) < 0.03 ? GOLD : 0;
  });
  for (let i = 0; i < 12; i++) p.line([cos(i * 0.4) * 8.6, sin(i * 0.4) * 8.6, 0], [cos(i * 0.4 + 0.5) * 8, sin(i * 0.4 + 0.5) * 8, 4], R.wood[1 + (i % 3)]);
}, { frames: 2, fps: 1 });
export const armour = thing("decor.armour", 40, [], (p, _f, v) => {
  const m = [R.tile, R.wood, R.lacquer][v % 3];
  p.box(-6, -6, 0, 6, 6, 4, R.stone, 3, masonry(5));
  for (const x of [-3, 1]) p.box(x, -1, 4, x + 3, 2, 13, m, 2);
  p.turn(0, 0, 12, 24, (t) => 3.8 + t * 1.6, m, 2.4, (t, a) => (t > 0.3 && abs(a) < 0.1 ? GOLD : t < 0.12 ? GOLD : 0));
  for (const x of [-7, 6]) (orb(p, x, 0, 20, 2.4, m, 2.6), p.box(x - 1, -1, 12, x + 1, 1, 21, m, 2));
  p.turn(0, 0, 24, 32, (t) => 3.4 * sqrt(max(0.1, 1 - (t * 1.3 - 0.4) ** 2)), m, 2.6, (t) => (t > 0.35 && t < 0.52 ? MANA : 0));
  p.line([0, 0, 32], [3, -3, 36], R.lacquer[3]);
  p.line([0, 0, 33], [4, -3, 34], R.lacquer[2]);
  p.box(8, 2, 3, 9, 3, 30, R.wood, 2);
  p.box(8, 2, 29, 9, 3, 36, R.tile, 4);
});
export const armillary = thing("decor.armillary", 42, [[0, 0, 24, 26]], (p, f, v) => {
  p.turn(0, 0, 0, 4, () => 5.4, R.stone, 2.8);
  p.turn(0, 0, 4, 13, (t) => 1.4 + (1 - t) * 1.6, R.lamp, 0.9);
  orb(p, 0, 0, 21, 3, SHINE[v % 3], 1.2);
  const ring = (tilt: number, turn: number, slot: number) => {
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * PI * 2;
      const [u, w] = [cos(a) * 10, sin(a) * 10];
      p.dot(u * cos(turn) * 0.8, u * sin(turn) * 0.8 + w * sin(tilt) * 0.6, 24 + w * cos(tilt), slot);
    }
  };
  ring(0.1, 0.4 + f * 0.4, R.lamp[1]);
  ring(1.2, f * 0.4, R.wood[3]);
  ring(-0.7, 1.4 - f * 0.4, GOLD);
  const a = f * 1.57;
  orb(p, cos(a) * 8, sin(a) * 8, 23, 1.4, SHINE[(v + 1) % 3], 1.4);
}, { frames: 4, fps: 2 });
export const pumpkin = thing("decor.pumpkin", 24, [[0, 0, 9, 28]], (p, _f, v) => {
  p.turn(0, 0, 0, 13, (t) => 8 * sqrt(max(0.15, 1 - (t * 2 - 1) ** 2)), [R.lacquer[1], R.lamp[0], R.lamp[0], R.lamp[1]], 1.8, (_t, a) => (floor((a + 2) * 4) % 2 && abs(((a + 2) * 4) % 1) < 0.24 ? R.lacquer[2] : 0));
  p.turn(0, 0, 12, 17, (t) => 1.4 - t * 0.5, R.foliage, 2.6);
  const [x, y] = p.at(0, 0, 6);
  const face = v % 2 ? ["##...##", ".#...#.", ".......", "#.###.#", ".#####."] : [".#...#.", "###.###", ".......", "#.#.#.#", ".#####."];
  const s = p.mirror ? 1 : -1;
  face.forEach((l, j) => [...l].forEach((c, i) => c === "#" && p.c.set(x + (i - 3) + s * 2, y + j - 1, R.lamp[2])));
});
export const runesign = thing("decor.runesign", 36, [[0, 0, 24, 20]], (p, _f, v) => {
  p.post(0, 0, 0, 30, R.bark, 2);
  for (const [i, [z, d]] of [[22, 1], [15, -1]].entries()) {
    p.box(d > 0 ? -2 : -9, 1, z, d > 0 ? 9 : 2, 2, z + 5, R.wood, 2, (q, a, b) => (q !== "top" && b > z && b < z + 4 && hash(a, b, v + i) > 0.6 ? [MANA, GOLD, ROSE][(v + i) % 3] : 0));
    p.box(d > 0 ? 9 : -10, 1, z + 1, d > 0 ? 10 : -9, 2, z + 4, R.wood, 2);
  }
  crystal(p, 0, 0, 29, 6, 1.6, GEMS[v % 3]);
});

// Gardens

/** Arched bridge of crystal. */
export const crystalBridge = thing("decor.crystalbridge", 44, [[40, 16, 20, 40]], (p) => {
  const arch = (x: number) => 2 + 14 * sin((max(0, Math.min(80, x)) / 80) * PI);
  const rail = (y: number) => {
    for (let x = 1; x < 80; x++) {
      const z = round(arch(x));
      p.box(x, y, z + 6, x + 1, y + 1, z + 8, R.tile, 4);
      if (x % 13 === 6) crystal(p, x, y, z, 13, 1.7, GEMS[0]);
    }
  };
  for (let x = 0; x < 80; x += 8) p.cast(x, 4, arch(x + 4) - 4, x + 8, 28, arch(x + 4));
  rail(3);
  p.field(0, 80, 4, 28, arch, 4, (x, y, d) => (d ? R.water[d > 2 ? 1 : 3] : (x + y) % 9 === 0 ? WHITE : x % 5 === 0 ? R.water[4] : MANA));
  rail(28);
}, { size: [5, 2] });
export const rootBridge = thing("decor.rootbridge", 22, [], (p) => {
  p.field(0, 64, 3, 13, (x, y) => 4 + sin((x / 64) * PI) * 5 + (hash(0, y, 3) > 0.5 ? 1 : 0), 4, (x, y, d) => (d ? R.bark[0] : hash((x + y * 3) >> 2, y, 4) > 0.8 ? R.foliage[3] : R.bark[1 + ((y + (sin(x * 0.2) > 0 ? 1 : 0)) % 3)]));
  p.cast(0, 3, 0, 64, 13, 7);
  for (const y of [2, 13]) for (let x = 0; x < 64; x++) {
    const z = 10 + sin((x / 64) * PI) * 5 + sin(x * 0.4 + y) * 1.4;
    p.dot(x, y, z, R.bark[3]);
    p.dot(x, y, z - 1, R.bark[1]);
    if (x % 12 === 5) p.line([x, y, 5], [x, y, z], R.bark[2]);
    if (x % 9 === 4) p.dot(x, y, z + 1, SHINE[(x >> 3) % 3][1]);
  }
}, { size: [4, 1] });
export const fairyPavilion = thing("building.fairypavilion", 64, [[16, 16, 16, 44]], (p, _f, v) => {
  p.turn(16, 16, 0, 4, () => 14, R.stone, 3);
  const leg = (i: number) => p.turn(16 + cos(i * 1.047) * 11, 16 + sin(i * 1.047) * 11, 4, 28, (t) => 1.2 + abs(t - 0.5), R.plaster, 2.6);
  for (const i of [3, 4, 5]) leg(i);
  orb(p, 16, 16, 6, 3, SHINE[v % 3], 1.2);
  for (const i of [0, 1, 2]) leg(i);
  const c = [R.sakura, R.water, R.foliage][v % 3];
  // Roof like a flower turned over.
  p.turn(16, 16, 26, 46, (t) => 16 * (1 - t) ** 0.7 + 0.8, c, 2.6, (t, f) => (floor((f + 2) * 3.5) % 2 ? c[t < 0.3 ? 3 : 2] : t < 0.08 ? WHITE : 0));
  crystal(p, 16, 16, 45, 10, 2, GEMS[v % 3]);
}, { size: [2, 2] });
/** Large garden around a pool of mana. */
export const starGarden = thing("building.stargarden", 80, [[40, 40, 10, 60], [12, 64, 14, 26], [66, 14, 14, 26]], (p, _f, v) => {
  p.iso.top(0, 0, 80, 0, 80, (x, y) => {
    const d = hypot(x - 40, y - 40);
    const ring = abs(d - 27) < 3 || ((abs(x - 40) < 3 || abs(y - 40) < 3) && d > 18);
    return d < 17 ? (d > 15 ? R.stone[4] : (round(d) + 1) % 5 < 2 ? MANA : R.water[d < 8 ? 4 : 3]) : ring ? ((x + y) % 5 ? R.plaster[2] : R.plaster[1]) : hash(x >> 1, y >> 1, v) > 0.9 ? SHINE[(x + y) % 3][1] : R.grass[hash(x >> 2, y >> 2, 5) > 0.6 ? 3 : 2];
  });
  const bed = (x: number, y: number, i: number) => {
    if (i % 3 === 0) (p.turn(x, y, 0, 16, () => 1.4, R.bark, 2), crown(p, x, y, 13, 8, leafRamp(i + v), i));
    else if (i % 3 === 1) crystal(p, x, y, 0, 18, 3.4, GEMS[(i + v) % 3]);
    else (stalk(p, x, y, 0, 11, 2), cap(p, x, y, 11, 7, 7, [R.lacquer, R.water][i % 2], i));
  };
  for (const [i, [x, y]] of [[12, 12], [32, 7], [7, 32]].entries()) bed(x, y, i + v);
  crystal(p, 40, 40, 1, 34, 6, GEMS[v % 3]);
  for (const [i, [x, y]] of [[68, 14], [14, 68], [73, 34], [34, 73], [66, 66], [54, 72], [72, 54]].entries()) bed(x, y, i + 2 + v);
}, { size: [5, 5] });
export const manaFountain = thing("decor.manafountain", 50, [[16, 16, 20, 44]], (p, f, v) => {
  const s = SHINE[v % 3];
  p.turn(16, 16, 0, 6, () => 14, R.stone, 2.8, (t, a) => (t > 0.3 && t < 0.6 && floor((a + 2) * 9) % 3 === 0 ? s[1] : 0));
  p.iso.top(6, 2, 30, 2, 30, (x, y) => (hypot(x - 16, y - 16) > 12 ? 0 : (round(hypot(x - 16, y - 16)) + 8 - f * 2) % 5 < 2 ? s[1] : R.water[4]));
  p.turn(16, 16, 6, 18, () => 2, R.stone, 3);
  p.turn(16, 16, 18, 22, (t) => 3 + t * 4, R.stone, 3);
  p.turn(16, 16, 22, 30, () => 1.3, R.stone, 3);
  orb(p, 16, 16, 30, 3, s, 1.2);
  for (let i = 0; i < 12; i++) for (let k = 0; k < 9; k++) {
    const a = i * 0.524;
    if ((k + f * 2 + i) % 4 === 3) continue;
    p.dot(16 + cos(a) * (3 + k), 16 + sin(a) * (3 + k), 32 + k * 1.2 - k * k * 0.5, k % 3 ? s[1] : WHITE);
  }
}, { size: [2, 2], frames: 4, fps: 7 });
export const fairyRing = thing("decor.fairyring", 20, [[16, 16, 6, 40]], (p, f, v) => {
  p.iso.top(0, 2, 30, 2, 30, (x, y) => {
    const d = hypot(x - 16, y - 16);
    return d > 12 ? 0 : abs(d - 7) < 0.7 ? SHINE[v % 3][1] : R.grass[hash(x >> 1, y >> 1, v) > 0.6 ? 4 : 3];
  });
  for (let i = 0; i < 10; i++) {
    const a = i * 0.628 + PI * 1.25;
    const [x, y, h] = [16 + cos(a) * 12.5, 16 + sin(a) * 12.5, 4 + (i % 3) * 2];
    stalk(p, x, y, 0, h, 1.2);
    cap(p, x, y, h, 3.4, 4, [R.lacquer, R.water, R.sakura][(i + v) % 3], i);
  }
  sparks(p, 16, 16, 10, 2, 16, 8, f, SHINE[v % 3] as number[]);
}, { size: [2, 2], frames: 4, fps: 3 });
export const glowPond = thing("decor.glowpond", 26, [[24, 24, 4, 56]], (p, f, v) => {
  p.iso.top(0, 1, 47, 1, 47, (x, y) => {
    const a = Math.atan2(y - 24, x - 24);
    const d = hypot(x - 24, y - 24) - sin(a * 3 + v) * 2.4;
    return d > 21 ? 0 : d > 18 ? R.stone[hash(x >> 1, y >> 1, 4) > 0.5 ? 3 : 2] : (floor(d + f) + round(sin(x * 0.4) * 2)) % 7 < 2 ? MANA : d < 9 ? R.water[4] : R.water[3];
  });
  for (let i = 0; i < 9; i++) rock(p, 24 + cos(i * 0.7) * 20, 24 + sin(i * 0.7) * 20, 0, 3, 4 + (i % 3) * 2, i);
  for (const [i, [x, y]] of [[18, 20], [30, 26], [22, 33]].entries()) {
    p.iso.top(1, x - 4, x + 4, y - 4, y + 4, (a, b) => (hypot(a - x, b - y) < 3.6 ? R.foliage[3] : 0));
    p.turn(x, y, 1, 5, (t) => 1 + t * 2, SHINE[(i + v) % 3], 1.3);
  }
  crystal(p, 40, 12, 0, 14, 2.6, GEMS[v % 3]);
}, { size: [3, 3], frames: 4, fps: 3 });
/** Potted root with a face. It screams when it is pulled out. */
export const mandrake = thing("decor.mandrake", 28, [], (p, f, v) => {
  p.turn(0, 0, 0, 9, (t) => 4.4 + t * 1.8, [R.earth, R.tile, R.stone][v % 3], 2.4, (t) => (t > 0.8 ? [R.earth, R.tile, R.stone][v % 3][3] : 0));
  p.turn(0, 0, 9, 17, (t) => 4 * sqrt(max(0.1, 1 - (t * 1.6 - 0.6) ** 2)), R.sand, 2);
  const [x, y] = p.at(0, 0, 13);
  const s = p.mirror ? 1 : -1;
  for (const d of [-1, 2]) p.c.set(x + d + s, y, R.bark[0]);
  p.c.set(x + s, y + 2, R.bark[0]);
  if (f) p.c.set(x + s + 1, y + 2, R.bark[0]);
  for (let i = 0; i < 6; i++) p.line([0, 0, 16], [cos(i) * 5, sin(i) * 5, 21 + (i % 3) + f], R.foliage[2 + (i % 3)]);
}, { frames: 2, fps: 1.5 });
export const herbBed = thing("decor.herbbed", 20, [], (p, _f, v) => {
  p.box(1, 1, 0, 31, 31, 5, R.bark, 2, (q, x, y) => (q === "top" ? (Math.min(x, y, 31 - x, 31 - y) < 3 ? R.wood[2] : R.bark[(x + y) % 3 ? 0 : 1]) : 0));
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const [x, y] = [6 + i * 6.5, 6 + j * 6.5];
    const k = (j + v) % 4;
    if (k === 0) crystal(p, x, y, 5, 6, 1.3, GEMS[i % 3]);
    else if (k === 1) shrub(p, x, y, 2.8, LEAF[(i + v) % 3], 5);
    else if (k === 2) (p.turn(x, y, 5, 9, () => 0.8, R.foliage, 2.5), orb(p, x, y, 8, 1.8, SHINE[(i + v) % 3], 1.2));
    else (stalk(p, x, y, 5, 3, 1), cap(p, x, y, 8, 2.6, 3, R.lacquer, i));
  }
}, { size: [2, 2] });

const rail = (key: string, fn: (p: Pen, v: number) => void) => thing(key, 26, [], (p, _f, v) => fn(p, v), { room: 4 });
export const crystalFence = rail("decor.crystalfence", (p, v) => {
  p.box(-8, -2, 0, 8, 2, 3, R.stone, 3);
  for (const [x, h] of [[-6, 11], [-2, 15], [2, 12], [6, 16]]) crystal(p, x, 0, 3, h, 1.9, GEMS[v % 3]);
});
export const vineFence = rail("decor.vinefence", (p, v) => {
  for (const x of [-7, 0, 7]) p.turn(x, 0, 0, 14, () => 1.2, R.bark, 2.4);
  for (let x = -8; x < 8; x++) for (const [z, k] of [[5, 0], [11, 2]]) {
    p.dot(x, 1, z + sin(x * 0.8 + k) * 2, R.foliage[3]);
    p.dot(x, 1, z - 1 + sin(x * 0.8 + k) * 2, R.foliage[2]);
    if ((x + k + 8) % 5 === 0) (p.dot(x, 2, z + 2, SHINE[v % 3][1]), p.dot(x + 1, 2, z + 2, SHINE[v % 3][1]), p.dot(x, 2, z + 3, WHITE));
  }
});
export const runeWall = rail("decor.runewall", (p, v) => {
  const [m, s] = [masonry(6), runes(6, v)];
  p.box(-8, -3, 0, 8, 3, 15, R.stone, 2, (f, a, z) => s(f, a + 64, z) || m(f, a, z));
  p.box(-8, -4, 15, 8, 4, 17, R.stone, 3);
});
export const thornHedge = rail("decor.thornhedge", (p, v) => {
  p.box(-8, -4, 0, 8, 4, 13, R.foliage, 1, (f, a, z) => {
    const q = hash((a + 64) >> 1, (z + 64) >> 1, 37 + v);
    return q > 0.93 ? SHINE[(v + 1) % 3][1] : q > 0.8 ? R.bark[2] : R.foliage[max(0, (f === "top" ? 2 : 1) + (q > 0.6 ? 1 : q < 0.25 ? -1 : 0))];
  });
  for (let i = 0; i < 5; i++) p.line([-7 + i * 3.4, 0, 12], [-6 + i * 3.4, 0, 17], R.bark[1 + (i % 2)]);
});
export const iceFence = rail("decor.icefence", (p) => {
  const ice: Ramp = [R.tile[2], R.tile[3], R.tile[4], MANA, WHITE];
  for (const x of [-6, 0, 6]) p.turn(x, 0, 0, 17, (t) => 2 * (1 - t) ** 0.5 + 0.4, ice, 2.4);
  for (const z of [4, 9]) p.box(-8, 0, z, 8, 1, z + 2, ice, 3);
  for (let x = -7; x < 8; x += 2) p.line([x, 1, 9], [x, 1, 6 + (x & 3)], WHITE);
});
